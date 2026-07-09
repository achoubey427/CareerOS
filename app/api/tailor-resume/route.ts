import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/tailor-resume
 *
 * Unified backend endpoint to rewrite a candidate's resume for a specific job match
 * using Gemini 2.5 Flash. Prevents duplicate calls, updates database lifecycle status,
 * calculates server-side optimization score, and preserves original ATS match linkage.
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Verify Gemini API Key configuration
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

    // 3. Parse and validate request parameters
    const body = await request.json().catch(() => ({}));
    const { job_match_id, regenerate = false } = body;

    if (!job_match_id) {
      return NextResponse.json({ success: false, error: 'Job Match ID is required.' }, { status: 400 });
    }

    // 4. Query target job matches metadata to verify ownership and grab context
    const { data: matchRecord, error: matchErr } = await supabase
      .from('job_matches')
      .select('id, user_id, resume_analysis_id, job_title, company_name, job_description, match_score, created_at')
      .eq('id', job_match_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (matchErr) {
      console.error('API Error: Failed to fetch job match', matchErr);
      return NextResponse.json({ success: false, error: `Database error: ${matchErr.message}` }, { status: 500 });
    }

    if (!matchRecord) {
      return NextResponse.json({ success: false, error: 'Job match record not found or access denied.' }, { status: 404 });
    }

    const atsBefore = matchRecord.match_score;
    const sourceMatchCreatedAt = matchRecord.created_at;

    // 5. Query user's current resume analysis text
    const { data: analysis, error: analysisErr } = await supabase
      .from('resume_analysis')
      .select('resume_text')
      .eq('id', matchRecord.resume_analysis_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (analysisErr) {
      console.error('API Error: Failed to fetch resume text', analysisErr);
      return NextResponse.json({ success: false, error: `Database error: ${analysisErr.message}` }, { status: 500 });
    }

    if (!analysis || !analysis.resume_text) {
      return NextResponse.json(
        { success: false, error: 'Original parsed resume text could not be loaded.' },
        { status: 400 }
      );
    }

    // 6. Duplicate Check / Caching (skip if regenerate is true)
    if (!regenerate) {
      const { data: existingDraft, error: draftErr } = await supabase
        .from('tailored_resumes')
        .select('*')
        .eq('job_match_id', job_match_id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (draftErr) {
        console.error('API Error: Failed to check existing tailored resume', draftErr);
      }

      if (existingDraft) {
        if (existingDraft.status === 'completed') {
          // Serve from cache and override source in JSON payload
          return NextResponse.json({
            success: true,
            tailoredResume: {
              ...existingDraft,
              generation_source: 'cached'
            }
          });
        } else if (existingDraft.status === 'generating') {
          return NextResponse.json(
            { success: false, error: 'Tailored resume generation is already in progress for this job match.' },
            { status: 429 }
          );
        }
      }
    }

    // 7. Transition Lifecycle State to 'generating'
    const initialSource = regenerate ? 'regenerated' : 'gemini';
    const { data: activeDraft, error: upsertErr } = await supabase
      .from('tailored_resumes')
      .upsert({
        user_id: user.id,
        job_match_id: job_match_id,
        original_resume: analysis.resume_text,
        tailored_resume: '',
        ats_before: atsBefore,
        ats_after: 0,
        optimization_score: 0,
        keywords_added: [],
        keywords_missing: [],
        optimization_summary: 'Tailoring in progress...',
        status: 'generating',
        generation_source: initialSource,
        source_match_created_at: sourceMatchCreatedAt,
        updated_at: new Date().toISOString()
      }, { onConflict: 'job_match_id' })
      .select('*')
      .single();

    if (upsertErr || !activeDraft) {
      console.error('API Error: Failed to create/update tailored resume lifecycle state', upsertErr);
      return NextResponse.json(
        { success: false, error: `Failed to initialize generator state: ${upsertErr?.message || 'Database error'}` },
        { status: 500 }
      );
    }

    // 8. Query Gemini 2.5 Flash to rewrite the resume
    let report;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      
      const prompt = `
        You are an expert recruiter and career consultant.
        Your task is to tailor the candidate's resume to match a target job description and position.
        
        Strict Rules & Constraints:
        1. Base the tailored resume ONLY on the facts, experience, companies, job titles, education, certifications, and skills explicitly present in the candidate's original resume.
        2. NEVER fabricate, hallucinate, or invent credentials, achievements, skills, certifications, projects, education, or employment history for the candidate.
        3. Do NOT create placeholder details (e.g. do not add "[Project name]" or "[Additional skill]"). If a skill requested in the job description is completely missing from the original resume, do NOT write it into the resume; instead, include it in the "keywords_missing" array.
        4. Rephrase, reorder, and emphasize the candidate's existing experience and technical stack to highlight alignment with the job description.
        5. Optimize phrasing and formatting layout so it is highly scannable by ATS Parsers.
        6. Produce the tailored resume as structured, clean plain text with standard markdown headers (like # Summary, # Experience, # Skills, # Education).
        
        Target Position: ${matchRecord.job_title}
        Company Name: ${matchRecord.company_name}
        
        Target Job Description:
        ${matchRecord.job_description}
      `;

      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              { text: prompt },
              { text: `Original Resume Text:\n\n${analysis.resume_text}` }
            ]
          }
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: 'OBJECT',
            properties: {
              tailored_resume: {
                type: 'STRING',
                description: 'The complete tailored plain-text resume formatted in clean markdown'
              },
              ats_after: {
                type: 'INTEGER',
                description: '0-100, estimated ATS compatibility score of the rewritten resume'
              },
              keywords_added: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Core keywords/skills from the job description that were highlighted or integrated'
              },
              keywords_missing: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Important keywords or requirements from the job description that could NOT be integrated due to lack of candidate credentials'
              },
              optimization_summary: {
                type: 'STRING',
                description: 'A brief description of what was optimized (e.g. keyword adjustments, emphasis)'
              }
            },
            required: [
              'tailored_resume',
              'ats_after',
              'keywords_added',
              'keywords_missing',
              'optimization_summary'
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
      if (!responseData.candidates || responseData.candidates.length === 0) {
        throw new Error('Gemini API returned no candidates.');
      }

      const textResponse = responseData.candidates[0]?.content?.parts?.[0]?.text;
      if (!textResponse) {
        throw new Error('Gemini API returned empty content parts.');
      }

      report = JSON.parse(textResponse);
    } catch (geminiErr: any) {
      console.error('API Error: Exception during Gemini resume tailoring', geminiErr);
      
      // Update database status to failed
      await supabase
        .from('tailored_resumes')
        .update({
          status: 'failed',
          optimization_summary: `Generation failed: ${geminiErr.message || geminiErr}`
        })
        .eq('job_match_id', job_match_id)
        .eq('user_id', user.id);

      return NextResponse.json(
        { success: false, error: `Resume tailoring execution failed: ${geminiErr.message || geminiErr}` },
        { status: 500 }
      );
    }

    // 9. Calculate Server-side Optimization Score
    const atsAfter = Math.min(100, Math.max(0, report.ats_after || 0));
    const optimizationScore = atsAfter - atsBefore;

    // 10. Update the tailored resume database record with the finalized text & metrics
    let finalRecord;
    try {
      const completedTime = new Date().toISOString();
      const { data: dbData, error: dbErr } = await supabase
        .from('tailored_resumes')
        .update({
          tailored_resume: report.tailored_resume,
          ats_after: atsAfter,
          optimization_score: optimizationScore,
          keywords_added: report.keywords_added,
          keywords_missing: report.keywords_missing,
          optimization_summary: report.optimization_summary,
          status: 'completed',
          updated_at: completedTime
        })
        .eq('job_match_id', job_match_id)
        .eq('user_id', user.id)
        .select('*')
        .single();

      if (dbErr || !dbData) {
        throw dbErr || new Error('Database update returned empty row.');
      }
      finalRecord = dbData;

      // 10b. Update confidence signals for existing active skills that were tailored
      try {
        const addedKeywords = report.keywords_added || [];
        if (addedKeywords.length > 0) {
          const { data: existingActiveSkills } = await supabase
            .from('user_skills')
            .select('id, name')
            .eq('user_id', user.id)
            .eq('is_recommended', false);

          if (existingActiveSkills && existingActiveSkills.length > 0) {
            const activeSkillsMap = new Map(
              existingActiveSkills.map(s => [s.name.trim().toLowerCase(), s.id])
            );

            for (const keyword of addedKeywords) {
              if (!keyword || typeof keyword !== 'string') continue;
              const cleanKeyword = keyword.trim().toLowerCase();

              if (activeSkillsMap.has(cleanKeyword)) {
                const skillId = activeSkillsMap.get(cleanKeyword);
                await supabase
                  .from('user_skills')
                  .update({
                    skill_source: 'tailored_resume',
                    confidence_score: 98,
                    updated_at: new Date().toISOString()
                  })
                  .eq('id', skillId);
              }
            }
          }
        }
      } catch (tailorHarvestErr) {
        console.warn('API Warning: Failed to update skill confidence from tailored keywords', tailorHarvestErr);
      }
    } catch (dbErr: any) {
      console.error('API Error: Failed to save finalized tailored resume', dbErr);
      return NextResponse.json(
        { success: false, error: `Failed to save tailored resume report: ${dbErr.message || dbErr}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      tailoredResume: finalRecord
    });

  } catch (globalErr: any) {
    console.error('API Error: Unhandled exception in POST /api/tailor-resume', globalErr);
    return NextResponse.json(
      { success: false, error: `Internal server crash: ${globalErr.message || globalErr}` },
      { status: 500 }
    );
  }
}
