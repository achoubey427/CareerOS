import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/optimize-resume
 *
 * Query user's current resume_text and analysis from public.resume_analysis,
 * send it to Gemini 2.5 Flash with optimization prompt, and store the
 * generated rewrite and ATS score delta in public.optimized_resumes.
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Verify environment configuration
    if (!process.env.GEMINI_API_KEY) {
      console.error('API Error: GEMINI_API_KEY is not defined in env variables');
      return NextResponse.json(
        { success: false, error: 'Gemini API Key (GEMINI_API_KEY) is not configured in your .env.local file.' },
        { status: 500 }
      );
    }

    // 2. Authenticate User
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      console.error('API Error: Authentication failed', authErr);
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    // 3. Query Previous Resume Analysis
    const { data: analysis, error: analysisErr } = await supabase
      .from('resume_analysis')
      .select('*')
      .eq('user_id', user.id)
      .maybeSingle();

    if (analysisErr) {
      console.error('API Error: Failed to fetch resume analysis', analysisErr);
      return NextResponse.json({ success: false, error: `Database error: ${analysisErr.message}` }, { status: 500 });
    }

    if (!analysis || analysis.analysis_status !== 'completed' || !analysis.resume_text) {
      return NextResponse.json(
        { success: false, error: 'Please analyze your resume first before generating an optimized version.' },
        { status: 400 }
      );
    }

    const atsBefore = analysis.ats_score || 0;

    // 4. Query Google Gemini Developer API (gemini-2.5-flash)
    let report;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      
      const prompt = `
        You are an expert ATS (Applicant Tracking System) recruiter and career consultant.
        Your task is to optimize the provided resume text.
        
        Strict Rules & Constraints:
        1. Do not fabricate, infer, or create personal details that are not present in the source resume.
        2. Never invent personal details, contact details, skills, certifications, companies, projects, degrees, employment history, or job titles.
        3. Only use information explicitly present in the uploaded resume.
        4. The optimizer may improve wording, phrasing, ATS formatting, and keyword placement only. It must NOT create qualifications, achievements, or experiences that do not exist in the source resume.
        5. Never generate placeholders such as:
           - [Your Name] / [Name]
           - [Your Email] / [Email]
           - [Phone Number] / [Phone]
           - [LinkedIn]
           - [GitHub]
           - Or any other bracketed templates.
        6. Preserve the following exactly as they appear in the source resume:
           - Name
           - Email
           - Phone Number
           - LinkedIn URL
           - GitHub URL
           - Existing dates
           - Existing company names
           - Existing project names
        7. If any of the above information is missing from the source resume, leave it completely absent instead of creating placeholders or contact templates.
        
        Here is the previous AI assessment report containing:
        - Current ATS Score: ${atsBefore}
        - Strengths: ${JSON.stringify(analysis.strengths)}
        - Weaknesses: ${JSON.stringify(analysis.weaknesses)}
        - Missing Skills: ${JSON.stringify(analysis.missing_skills)}
        - Suggestions: ${JSON.stringify(analysis.suggestions)}
        
        Instructions:
        1. Rewrite the resume text to fully address the identified weaknesses, missing skills, and suggestions, while strictly adhering to the Strict Rules & Constraints above.
        2. Format the rewritten resume cleanly in plain text. Do not omit any sections; preserve all history, experience dates, and contact details from the original.
        3. Evaluate the newly optimized resume and assign it a new estimated ATS Score (0-100). This score must reflect the improved compatibility (e.g. higher than the current score of ${atsBefore}).
        4. Provide a list of 3 to 5 clear improvements made (e.g. "Integrated critical PostgreSQL keywords", "Quantified tech impact in experience bullet 1").
      `;

      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { text: `Resume Text:\n\n${analysis.resume_text}` }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              optimized_resume: {
                type: 'STRING',
                description: 'The fully rewritten, ATS-friendly plain text resume'
              },
              ats_after: {
                type: 'INTEGER',
                description: 'Estimated new ATS compatibility score (0-100)'
              },
              ats_improvements: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: '3 to 5 specific ATS improvements made during optimization'
              }
            },
            required: ['optimized_resume', 'ats_after', 'ats_improvements']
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
      console.error('API Error: Exception during Gemini resume optimization', geminiErr);
      return NextResponse.json(
        { success: false, error: `Gemini optimization execution failed: ${geminiErr.message || geminiErr}` },
        { status: 500 }
      );
    }

    const atsAfter = report.ats_after || 0;
    const optimizationScore = atsAfter - atsBefore;

    // 5. Save results to public.optimized_resumes
    try {
      const completedTime = new Date().toISOString();
      const { error: dbErr } = await supabase
        .from('optimized_resumes')
        .upsert({
          user_id: user.id,
          original_resume: analysis.resume_text,
          optimized_resume: report.optimized_resume,
          ats_before: atsBefore,
          ats_after: atsAfter,
          optimization_score: optimizationScore,
          ats_improvements: report.ats_improvements,
          updated_at: completedTime,
        });

      if (dbErr) {
        throw dbErr;
      }
    } catch (dbErr: any) {
      console.error('API Error: Exception saving optimized resume to database', dbErr);
      return NextResponse.json(
        { success: false, error: `Failed to save optimized resume: ${dbErr.message || dbErr}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      optimized_resume: report.optimized_resume,
      ats_before: atsBefore,
      ats_after: atsAfter,
      optimization_score: optimizationScore,
      ats_improvements: report.ats_improvements
    });

  } catch (globalErr: any) {
    console.error('API Error: Unhandled exception in POST /api/optimize-resume', globalErr);
    return NextResponse.json(
      { success: false, error: `Internal server crash: ${globalErr.message || globalErr}` },
      { status: 500 }
    );
  }
}
