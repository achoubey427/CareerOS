import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/resume/sections
 * Returns the structured resume sections. If not present in `resume_sections`,
 * it attempts to parse the raw resume text from the user's `resume_analysis` report via Gemini
 * and initialize the `resume_sections` row.
 *
 * PUT /api/resume/sections
 * Manually updates the active resume sections.
 */

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // 1. Check if sections already exist
    const { data: sections, error: fetchErr } = await supabase
      .from('resume_sections')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (sections) {
      return NextResponse.json({ success: true, data: sections });
    }

    // 2. If not, fetch raw resume text to initialize
    const { data: analysis } = await supabase
      .from('resume_analysis')
      .select('resume_text')
      .eq('user_id', user.id)
      .maybeSingle();

    const defaultSections = {
      user_id: user.id,
      professional_summary: '',
      experience: '',
      projects: '',
      skills: '',
      education: '',
      certifications: '',
      achievements: ''
    };

    if (!analysis?.resume_text) {
      // Create empty sections if no resume is analyzed yet
      const { data: newSections, error: insertErr } = await supabase
        .from('resume_sections')
        .insert(defaultSections)
        .select('*')
        .single();

      if (insertErr) {
        return NextResponse.json({ success: false, error: insertErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, data: newSections });
    }

    // 3. Use Gemini to parse the raw resume into structured sections
    if (!process.env.GEMINI_API_KEY) {
      console.error('Missing GEMINI_API_KEY');
      // Fallback: create empty sections
      const { data: newSections } = await supabase
        .from('resume_sections')
        .insert(defaultSections)
        .select('*')
        .single();
      return NextResponse.json({ success: true, data: newSections });
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const prompt = `You are an expert resume parser. Analyze the following raw resume text and extract the content into the following 7 standard sections:
1. "professional_summary" (Professional summary or profile)
2. "experience" (Work experience/employment history)
3. "projects" (Personal or professional projects)
4. "skills" (Technical and soft skills list)
5. "education" (Degrees, schools, university education)
6. "certifications" (Certifications, licenses, courses)
7. "achievements" (Awards, publications, honors, key accomplishments)

If a section does not exist or has no relevant content in the raw text, use an empty string. Preserve the exact content, dates, bullet points, and facts. Clean up formatting if necessary, but do not fabricate any details.

Raw Resume Text:
${analysis.resume_text}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: 'application/json',
            responseSchema: {
              type: 'OBJECT',
              properties: {
                professional_summary: { type: 'STRING' },
                experience: { type: 'STRING' },
                projects: { type: 'STRING' },
                skills: { type: 'STRING' },
                education: { type: 'STRING' },
                certifications: { type: 'STRING' },
                achievements: { type: 'STRING' }
              },
              required: [
                'professional_summary', 'experience', 'projects', 'skills', 'education', 'certifications', 'achievements'
              ]
            }
          }
        })
      });

      if (!response.ok) {
        throw new Error(`Gemini API returned status ${response.status}`);
      }

      const resData = await response.json();
      const parsedText = resData.candidates?.[0]?.content?.parts?.[0]?.text;
      const parsedObj = JSON.parse(parsedText);

      const parsedSections = {
        user_id: user.id,
        professional_summary: parsedObj.professional_summary || '',
        experience: parsedObj.experience || '',
        projects: parsedObj.projects || '',
        skills: parsedObj.skills || '',
        education: parsedObj.education || '',
        certifications: parsedObj.certifications || '',
        achievements: parsedObj.achievements || ''
      };

      const { data: newSections, error: insertErr } = await supabase
        .from('resume_sections')
        .insert(parsedSections)
        .select('*')
        .single();

      if (insertErr) {
        return NextResponse.json({ success: false, error: insertErr.message }, { status: 500 });
      }

      return NextResponse.json({ success: true, data: newSections });
    } catch (geminiErr: any) {
      console.error('Gemini split failed, falling back to empty sections:', geminiErr);
      const { data: newSections } = await supabase
        .from('resume_sections')
        .insert(defaultSections)
        .select('*')
        .single();
      return NextResponse.json({ success: true, data: newSections });
    }
  } catch (error: any) {
    console.error('Sections GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { professional_summary, experience, projects, skills, education, certifications, achievements } = body;

    const { data: updatedSections, error: updateErr } = await supabase
      .from('resume_sections')
      .update({
        professional_summary,
        experience,
        projects,
        skills,
        education,
        certifications,
        achievements,
        updated_at: new Date().toISOString()
      })
      .eq('user_id', user.id)
      .select('*')
      .single();

    if (updateErr) {
      return NextResponse.json({ success: false, error: updateErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: updatedSections });
  } catch (error: any) {
    console.error('Sections PUT error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
