import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { PDFParse } from 'pdf-parse';

/**
 * POST /api/analyze
 *
 * Extract text from the user's private PDF resume, send it to Google Gemini (gemini-2.5-flash),
 * perform ATS compatibility audit, and save results in public.resume_analysis.
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Verify environment configuration
    if (!process.env.GEMINI_API_KEY) {
      console.error('API Error: GEMINI_API_KEY is not defined in env variables');
      return NextResponse.json(
        { success: false, error: 'Gemini API Key (GEMINI_API_KEY) is not configured in your .env.local file. Please add it to resume analysis.' },
        { status: 500 }
      );
    }

    // 2. Authenticate User
    const supabase = createClient();
    let user;
    try {
      const { data: { user: authUser }, error: authErr } = await supabase.auth.getUser();
      if (authErr || !authUser) {
        console.error('API Error: Authentication failed', authErr);
        return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
      }
      user = authUser;
    } catch (authException: any) {
      console.error('API Error: Exception during authentication', authException);
      return NextResponse.json({ success: false, error: `Auth connection error: ${authException.message || authException}` }, { status: 500 });
    }

    // 3. Query User Profile for Resume path
    let profile;
    try {
      const { data: userProfile, error: profileErr } = await supabase
        .from('profiles')
        .select('resume_url')
        .eq('id', user.id)
        .single();

      if (profileErr || !userProfile?.resume_url) {
        console.error('API Error: Profile resume path not found', profileErr);
        return NextResponse.json(
          { success: false, error: 'No uploaded resume found. Please upload a PDF resume in your profile settings first.' },
          { status: 400 }
        );
      }
      profile = userProfile;
    } catch (profileException: any) {
      console.error('API Error: Exception during profiles query', profileException);
      return NextResponse.json({ success: false, error: `Database query error: ${profileException.message || profileException}` }, { status: 500 });
    }

    // 4. Initialize analysis entry as 'pending'
    try {
      const { error: upsertErr } = await supabase
        .from('resume_analysis')
        .upsert({
          user_id: user.id,
          analysis_status: 'pending',
          updated_at: new Date().toISOString(),
        });
      if (upsertErr) {
        throw upsertErr;
      }
    } catch (upsertException: any) {
      console.error('API Error: Exception during upserting pending status', upsertException);
      return NextResponse.json({ success: false, error: `Failed to initialize analysis status: ${upsertException.message || upsertException}` }, { status: 500 });
    }

    // 5. Download private PDF file
    let fileData;
    try {
      const { data: downloadData, error: downloadErr } = await supabase.storage
        .from('resumes')
        .download(profile.resume_url);

      if (downloadErr || !downloadData) {
        throw new Error(downloadErr?.message || 'Empty file data');
      }
      fileData = downloadData;
    } catch (downloadException: any) {
      console.error('API Error: Exception during PDF download', downloadException);
      try {
        await supabase
          .from('resume_analysis')
          .update({
            analysis_status: 'failed',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);
      } catch (dbUpdateErr) {
        console.error('Failed to update analysis status to failed:', dbUpdateErr);
      }

      return NextResponse.json(
        { success: false, error: `Failed to download resume from private storage: ${downloadException.message || downloadException}` },
        { status: 500 }
      );
    }

    // 6. Extract PDF plain text
    let resumeText = '';
    try {
      const buffer = Buffer.from(await fileData.arrayBuffer());
      const parser = new PDFParse({ data: buffer });
      try {
        const textResult = await parser.getText();
        resumeText = textResult.text || '';
      } finally {
        await parser.destroy();
      }
      
      if (!resumeText.trim()) {
        throw new Error('The PDF file appears to contain no indexable text. Please ensure it is not scanned/an image.');
      }
    } catch (parseErr: any) {
      console.error('API Error: Exception during PDF text extraction', parseErr);
      try {
        await supabase
          .from('resume_analysis')
          .update({
            analysis_status: 'failed',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);
      } catch (dbUpdateErr) {
        console.error('Failed to update analysis status to failed:', dbUpdateErr);
      }

      return NextResponse.json(
        { success: false, error: `PDF text extraction failed: ${parseErr.message || parseErr}` },
        { status: 500 }
      );
    }

    // 7. Query Google Gemini Developer API (gemini-2.5-flash)
    let report;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: `You are an expert ATS (Applicant Tracking System) recruiter and career consultant.
Analyze the following resume text and provide a structured JSON assessment report.

Resume Text:
${resumeText}`
              }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              resume_score: {
                type: 'INTEGER',
                description: '0-100, representing general resume formatting/quality/impact'
              },
              ats_score: {
                type: 'INTEGER',
                description: '0-100, representing ATS compatibility, searchability, and keyword optimization'
              },
              strengths: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: '3 to 5 clear strengths'
              },
              weaknesses: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: '3 to 5 clear areas of improvement'
              },
              missing_skills: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: '3 to 5 critical skills or technologies commonly sought after but omitted or weak'
              },
              suggestions: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: '3 to 5 actionable suggestions for improvement'
              },
              extracted_skills: {
                type: 'ARRAY',
                items: {
                  type: 'OBJECT',
                  properties: {
                    name: { type: 'STRING' },
                    level: { type: 'INTEGER', description: '0-100 representing proficiency' },
                    category: { type: 'STRING', description: 'one of: framework, language, database, cloud, tool, soft_skill, leadership' },
                    confidence_score: { type: 'INTEGER', description: '0-100 representing extraction confidence' }
                  },
                  required: ['name', 'level', 'category', 'confidence_score']
                },
                description: 'Extracted list of skills found in the resume.'
              }
            },
            required: [
              'resume_score',
              'ats_score',
              'strengths',
              'weaknesses',
              'missing_skills',
              'suggestions',
              'extracted_skills'
            ]
          }
        }
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Gemini API returned status ${response.status}: ${errorText}`);
      }

      const responseData = await response.json();
      if (!responseData.candidates || responseData.candidates.length === 0) {
        if (responseData.promptFeedback) {
          throw new Error(`Gemini API query blocked by safety settings: ${JSON.stringify(responseData.promptFeedback)}`);
        }
        throw new Error('Gemini API returned no candidates.');
      }

      const textResponse = responseData.candidates[0]?.content?.parts?.[0]?.text;
      if (!textResponse) {
        throw new Error('Gemini API returned an empty content part.');
      }

      report = JSON.parse(textResponse);
    } catch (geminiErr: any) {
      console.error('API Error: Exception during Gemini analysis', geminiErr);
      try {
        await supabase
          .from('resume_analysis')
          .update({
            analysis_status: 'failed',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);
      } catch (dbUpdateErr) {
        console.error('Failed to update analysis status to failed:', dbUpdateErr);
      }

      return NextResponse.json(
        { success: false, error: `Gemini analysis execution failed: ${geminiErr.message || geminiErr}` },
        { status: 500 }
      );
    }

    // 8. Save completion to database
    try {
      const completedTime = new Date().toISOString();
      const { error: dbErr } = await supabase
        .from('resume_analysis')
        .update({
          resume_text: resumeText,
          resume_score: report.resume_score,
          ats_score: report.ats_score,
          strengths: report.strengths,
          weaknesses: report.weaknesses,
          missing_skills: report.missing_skills,
          suggestions: report.suggestions,
          analysis_status: 'completed',
          analyzed_at: completedTime,
          updated_at: completedTime,
        })
        .eq('user_id', user.id);

      if (dbErr) {
        throw dbErr;
      }

      // 8b. Parse and save extracted skills to user_skills
      if (report.extracted_skills && Array.isArray(report.extracted_skills)) {
        const VALID_CATEGORIES = ['framework', 'language', 'database', 'cloud', 'tool', 'soft_skill', 'leadership'];
        for (const skill of report.extracted_skills) {
          if (!skill.name || typeof skill.name !== 'string') continue;
          
          const cat = VALID_CATEGORIES.includes(skill.category) ? skill.category : 'tool';
          const level = typeof skill.level === 'number' ? Math.min(100, Math.max(0, skill.level)) : 50;
          const conf = typeof skill.confidence_score === 'number' ? Math.min(100, Math.max(0, skill.confidence_score)) : 80;

          await supabase
            .from('user_skills')
            .upsert({
              user_id: user.id,
              name: skill.name.trim(),
              level,
              category: cat,
              skill_source: 'resume_analysis',
              confidence_score: conf,
              is_recommended: false,
              updated_at: new Date().toISOString()
            }, { onConflict: 'user_id,name' });
        }
      }
    } catch (dbErr: any) {
      console.error('API Error: Exception saving report to database', dbErr);
      try {
        await supabase
          .from('resume_analysis')
          .update({
            analysis_status: 'failed',
            updated_at: new Date().toISOString(),
          })
          .eq('user_id', user.id);
      } catch (dbUpdateErr) {
        console.error('Failed to update analysis status to failed:', dbUpdateErr);
      }

      return NextResponse.json(
        { success: false, error: `Failed to save analysis report: ${dbErr.message || dbErr}` },
        { status: 500 }
      );
    }

    // Force profile score trigger updates (if standard profile flow references it)
    try {
      await supabase
        .from('profiles')
        .update({
          profile_completion_percentage: undefined, // this forces re-triggering completion trigger
        })
        .eq('id', user.id);
    } catch (triggerErr) {
      console.warn('API Warning: Failed to force profile completion trigger', triggerErr);
    }

    return NextResponse.json({ success: true, report });

  } catch (globalErr: any) {
    console.error('API Error: Unhandled exception in POST /api/analyze', globalErr);
    return NextResponse.json(
      { success: false, error: `Internal server crash: ${globalErr.message || globalErr}` },
      { status: 500 }
    );
  }
}
