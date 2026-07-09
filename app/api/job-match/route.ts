import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

/**
 * POST /api/job-match
 *
 * Load user's resume_text from resume_analysis, send it alongside the target
 * job title, company name, and job description to Gemini 2.5 Flash.
 * Returns the matching breakdown, weighted scores, and saves to public.job_matches.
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
    const { job_title, company_name, job_description } = body;

    if (!job_title || !job_title.trim()) {
      return NextResponse.json({ success: false, error: 'Job Title is required.' }, { status: 400 });
    }
    if (!company_name || !company_name.trim()) {
      return NextResponse.json({ success: false, error: 'Company Name is required.' }, { status: 400 });
    }
    if (!job_description || !job_description.trim()) {
      return NextResponse.json({ success: false, error: 'Job Description is required.' }, { status: 400 });
    }

    // 4. Query user's current resume analysis record
    const { data: analysis, error: analysisErr } = await supabase
      .from('resume_analysis')
      .select('id, resume_text, analysis_status')
      .eq('user_id', user.id)
      .maybeSingle();

    if (analysisErr) {
      console.error('API Error: Failed to fetch resume analysis', analysisErr);
      return NextResponse.json({ success: false, error: `Database error: ${analysisErr.message}` }, { status: 500 });
    }

    if (!analysis || analysis.analysis_status !== 'completed' || !analysis.resume_text) {
      return NextResponse.json(
        { success: false, error: 'Please upload and analyze your resume first before using the Job Match Analyzer.' },
        { status: 400 }
      );
    }

    // 5. Query Google Gemini Developer API (gemini-2.5-flash)
    let report;
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
      
      const prompt = `
        You are an expert ATS (Applicant Tracking System) recruiter and career consultant.
        Your task is to analyze the candidate's resume text against a target job description and title.
        
        Strict Rules & Constraints:
        1. Evaluate only the information explicitly present in the provided resume.
        2. Never invent qualifications, experience, skills, certifications, projects, education, or employment history for the candidate.
        3. Break down compatibility into four sub-scores (0-100 scale):
           - Skills Alignment: Matches candidate technical/soft skills with job requirements.
           - Experience Alignment: Matches work achievements, job titles, and scope with job requirements.
           - Education Alignment: Matches degrees, courses, and educational background with job qualifications.
           - Keyword Coverage: Percent of core job description keywords represented in the resume.
        4. Identify:
           - matching_keywords: Core technical skills/keywords present in both.
           - missing_keywords: Important skills/keywords in the job description that are weakly referenced or omitted in the resume.
           - critical_missing_keywords: Must-have keywords, required core stack elements, or certifications that the job description demands but the resume completely lacks.
           - strengths: Bullet points highlighting where the candidate aligns well.
           - weaknesses: Bullet points highlighting gaps where the candidate fails to meet requirements.
           - recommendations: Actionable advice on how the candidate can format or expand upon their existing history to better match this job.
        
        Target Position: ${job_title}
        Company Name: ${company_name}
        
        Target Job Description:
        ${job_description}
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
              skills_score: {
                type: 'INTEGER',
                description: '0-100, score for skills alignment'
              },
              experience_score: {
                type: 'INTEGER',
                description: '0-100, score for experience alignment'
              },
              education_score: {
                type: 'INTEGER',
                description: '0-100, score for education alignment'
              },
              keyword_score: {
                type: 'INTEGER',
                description: '0-100, score for keyword coverage'
              },
              matching_keywords: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Core skills or technical terms found in both'
              },
              missing_keywords: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Skills in job description weakly represented or omitted in resume'
              },
              critical_missing_keywords: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Must-have skills, core tools, or certifications missing from the resume'
              },
              strengths: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Key areas of strong alignment'
              },
              weaknesses: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Major gaps or lack of qualifications'
              },
              recommendations: {
                type: 'ARRAY',
                items: { type: 'STRING' },
                description: 'Actionable recommendations for formatting/phrasing optimization'
              }
            },
            required: [
              'skills_score',
              'experience_score',
              'education_score',
              'keyword_score',
              'matching_keywords',
              'missing_keywords',
              'critical_missing_keywords',
              'strengths',
              'weaknesses',
              'recommendations'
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
        throw new Error('Gemini API returned no candidates.');
      }

      const textResponse = responseData.candidates[0]?.content?.parts?.[0]?.text;
      if (!textResponse) {
        throw new Error('Gemini API returned empty content parts.');
      }

      report = JSON.parse(textResponse);
    } catch (geminiErr: any) {
      console.error('API Error: Exception during Gemini job matching evaluation', geminiErr);
      return NextResponse.json(
        { success: false, error: `Gemini matching execution failed: ${geminiErr.message || geminiErr}` },
        { status: 500 }
      );
    }

    // 6. Calculate Weighted ATS Match Score
    // Skills: 40%, Experience: 30%, Education: 10%, Keyword Coverage: 20%
    const skillsWeight = (report.skills_score || 0) * 0.40;
    const experienceWeight = (report.experience_score || 0) * 0.30;
    const educationWeight = (report.education_score || 0) * 0.10;
    const keywordWeight = (report.keyword_score || 0) * 0.20;
    
    const rawScore = skillsWeight + experienceWeight + educationWeight + keywordWeight;
    const matchScore = Math.round(rawScore);

    // 7. Determine Match Grade
    let matchGrade = 'Weak Match';
    if (matchScore >= 85) {
      matchGrade = 'Excellent Match';
    } else if (matchScore >= 70) {
      matchGrade = 'Good Match';
    } else if (matchScore >= 50) {
      matchGrade = 'Moderate Match';
    }

    // 8. Save Job Match details in database public.job_matches
    let matchRecord;
    try {
      const completedTime = new Date().toISOString();
      const { data: dbData, error: dbErr } = await supabase
        .from('job_matches')
        .insert({
          user_id: user.id,
          resume_analysis_id: analysis.id,
          job_title: job_title.trim(),
          company_name: company_name.trim(),
          job_description: job_description.trim(),
          match_score: matchScore,
          match_grade: matchGrade,
          skills_score: report.skills_score,
          experience_score: report.experience_score,
          education_score: report.education_score,
          keyword_score: report.keyword_score,
          matching_keywords: report.matching_keywords,
          missing_keywords: report.missing_keywords,
          critical_missing_keywords: report.critical_missing_keywords,
          strengths: report.strengths,
          weaknesses: report.weaknesses,
          recommendations: report.recommendations,
          optimized_for_job: false,
          created_at: completedTime,
          updated_at: completedTime
        })
        .select('*')
        .single();

      if (dbErr || !dbData) {
        throw dbErr || new Error('Database insert returned empty row.');
      }
      matchRecord = dbData;

      // 8b. Harvest recommended skills from missing keywords
      try {
        const missing = [
          ...(report.missing_keywords || []),
          ...(report.critical_missing_keywords || [])
        ];

        if (missing.length > 0) {
          // Fetch existing active skills to avoid overriding them
          const { data: existingSkills } = await supabase
            .from('user_skills')
            .select('name, is_recommended')
            .eq('user_id', user.id);

          const activeSkillsSet = new Set(
            (existingSkills || [])
              .filter(s => !s.is_recommended)
              .map(s => s.name.trim().toLowerCase())
          );

          // Simple categorizer heuristic
          const categorizeSkill = (name: string): string => {
            const n = name.toLowerCase();
            const languages = ['javascript', 'typescript', 'python', 'ruby', 'golang', 'rust', 'c++', 'java', 'html', 'css', 'sql', 'bash', 'php', 'swift', 'kotlin'];
            const databases = ['postgres', 'postgresql', 'mysql', 'mongodb', 'redis', 'supabase', 'oracle', 'dynamodb', 'sqlite', 'cassandra'];
            const clouds = ['aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'cloud', 'devops', 'jenkins', 'ansible'];
            const frameworks = ['react', 'next.js', 'nextjs', 'angular', 'vue', 'express', 'django', 'flask', 'rails', 'tailwind', 'bootstrap', 'jquery'];
            const leaderships = ['leadership', 'management', 'mentorship', 'strategy', 'agile', 'scrum', 'collaboration', 'communication'];
            const softSkills = ['communication', 'problem solving', 'teamwork', 'adaptability', 'creativity', 'work ethic', 'interpersonal'];

            if (languages.some(x => n.includes(x))) return 'language';
            if (databases.some(x => n.includes(x))) return 'database';
            if (clouds.some(x => n.includes(x))) return 'cloud';
            if (frameworks.some(x => n.includes(x))) return 'framework';
            if (leaderships.some(x => n.includes(x))) return 'leadership';
            if (softSkills.some(x => n.includes(x))) return 'soft_skill';
            return 'tool';
          };

          for (const rawName of missing) {
            if (!rawName || typeof rawName !== 'string' || rawName.trim() === '') continue;
            const cleanName = rawName.trim();
            const lowerName = cleanName.toLowerCase();

            // Skip if the user already has this skill as active
            if (activeSkillsSet.has(lowerName)) continue;

            const category = categorizeSkill(cleanName);

            await supabase
              .from('user_skills')
              .upsert({
                user_id: user.id,
                name: cleanName,
                level: 0,
                category,
                skill_source: 'job_match',
                confidence_score: 80,
                is_recommended: true,
                job_match_id: matchRecord.id,
                updated_at: new Date().toISOString()
              }, { onConflict: 'user_id,name' });
          }
        }
      } catch (harvestErr) {
        console.warn('API Warning: Failed to harvest recommended skills', harvestErr);
      }
    } catch (dbErr: any) {
      console.error('API Error: Exception saving job match results to database', dbErr);
      return NextResponse.json(
        { success: false, error: `Failed to save job match report: ${dbErr.message || dbErr}` },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      match: matchRecord
    });

  } catch (globalErr: any) {
    console.error('API Error: Unhandled exception in POST /api/job-match', globalErr);
    return NextResponse.json(
      { success: false, error: `Internal server crash: ${globalErr.message || globalErr}` },
      { status: 500 }
    );
  }
}
