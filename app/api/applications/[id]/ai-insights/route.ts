import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/applications/[id]/ai-insights
 * Calls Gemini to analyze the job description against the user's resume.
 * Saves the structured JSON recommendations back to public.applications.ai_recommendations.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    // 1. Environment Guard
    if (!process.env.GEMINI_API_KEY) {
      console.error('API Error: GEMINI_API_KEY is not defined');
      return NextResponse.json(
        { success: false, error: 'Gemini API Key is not configured on this server.' },
        { status: 500 }
      );
    }

    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { id: appId } = params;

    // 2. Query Job Application Details
    const { data: app, error: appErr } = await supabase
      .from('applications')
      .select('*')
      .eq('id', appId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (appErr || !app) {
      return NextResponse.json({ success: false, error: 'Application not found or unauthorized.' }, { status: 404 });
    }

    // 3. Query Resume Details (either linked or user's latest analysis)
    let resumeText = '';
    let analysisId = app.resume_analysis_id;

    if (analysisId) {
      const { data: analysis } = await supabase
        .from('resume_analysis')
        .select('resume_text')
        .eq('id', analysisId)
        .maybeSingle();
      if (analysis) {
        resumeText = analysis.resume_text || '';
      }
    } else {
      // Fallback to latest completed analysis for this user
      const { data: latestAnalysis } = await supabase
        .from('resume_analysis')
        .select('id, resume_text')
        .eq('user_id', user.id)
        .eq('analysis_status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (latestAnalysis) {
        resumeText = latestAnalysis.resume_text || '';
        analysisId = latestAnalysis.id;
      }
    }

    if (!resumeText) {
      return NextResponse.json({
        success: false,
        error: 'Please upload and analyze a resume first to generate personalized AI insights.'
      }, { status: 400 });
    }

    // 4. Query Gemini API for structured JSON insights
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
    
    const prompt = `
      You are an expert AI Career Coach and ATS recruiter.
      Your task is to analyze the provided Job Description for a role at "${app.company_name}" (Title: "${app.job_title}") against the user's Resume Text.
      
      Generate a structured preparation and outreach package for this job application.
      
      Strict Rules & Constraints:
      1. Never fabricate user credentials, name, email, projects, dates, or other facts.
      2. If details are missing, use general placeholders that are obvious, or leave them out. Do not make up qualifications.
      3. Focus recommendations strictly on helping the candidate understand how to pitch their existing skills for this role.

      Return a JSON object conforming exactly to this schema:
      {
        "recruiter_outreach": "A short, professional outreach message to a recruiter or hiring manager at this company, tailored to this role and referencing matching strengths in the resume.",
        "follow_up_template": "A follow-up email template to send 7 days after applying, checking on status.",
        "strategic_prep": [
          "Exactly 3 strategic bullet points regarding how the candidate should pitch their profile (e.g. emphasize specific projects, highlight particular methodologies)."
        ],
        "company_research": [
          "Exactly 3 critical company or sector research points they should look into before talking to anyone (e.g. check their product updates, check recent tech stack choices)."
        ],
        "interview_focus": [
          "Exactly 3 typical interview topics or technical/behavioral questions they will likely face for this specific job title and company."
        ],
        "negotiation_notes": "Custom salary/benefits negotiation recommendations or market intelligence based on the role and industry."
      }
    `;

    const payload = {
      contents: [
        {
          role: 'user',
          parts: [
            { text: prompt },
            { text: `Job Description:\n\n${app.job_description || 'Not provided'}\n\nResume Text:\n\n${resumeText}` }
          ]
        }
      ],
      generationConfig: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            recruiter_outreach: { type: 'STRING' },
            follow_up_template: { type: 'STRING' },
            strategic_prep: { type: 'ARRAY', items: { type: 'STRING' } },
            company_research: { type: 'ARRAY', items: { type: 'STRING' } },
            interview_focus: { type: 'ARRAY', items: { type: 'STRING' } },
            negotiation_notes: { type: 'STRING' }
          },
          required: [
            'recruiter_outreach',
            'follow_up_template',
            'strategic_prep',
            'company_research',
            'interview_focus',
            'negotiation_notes'
          ]
        }
      }
    };

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Gemini API returned status ${response.status}: ${errorText}`);
    }

    const responseData = await response.json();
    const textResponse = responseData.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!textResponse) {
      throw new Error('Gemini API returned empty content parts.');
    }

    const insights = JSON.parse(textResponse);

    // 5. Cache the recommendations back to the applications table
    const { error: cacheErr } = await supabase
      .from('applications')
      .update({
        ai_recommendations: insights,
        resume_analysis_id: analysisId // Link/Update the active resume reference
      })
      .eq('id', appId);

    if (cacheErr) {
      console.error('Failed to cache AI recommendations:', cacheErr);
    }

    return NextResponse.json({ success: true, insights });

  } catch (err: any) {
    console.error('Unhandled exception in POST /api/applications/[id]/ai-insights:', err);
    return NextResponse.json({ success: false, error: `AI analysis failed: ${err.message || err}` }, { status: 500 });
  }
}
