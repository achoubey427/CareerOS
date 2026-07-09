import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * POST /api/resume/optimize
 * Optimizes a single resume section using Gemini.
 * Body: { sectionName: string, content: string }
 */
export async function POST(request: NextRequest) {
  try {
    // 1. Verify environment
    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        { success: false, error: 'Gemini API Key is not configured.' },
        { status: 500 }
      );
    }

    // 2. Authenticate
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    // 3. Parse request
    const body = await request.json();
    const { sectionName, content } = body;

    if (!sectionName || typeof content !== 'string') {
      return NextResponse.json(
        { success: false, error: 'sectionName and content strings are required.' },
        { status: 400 }
      );
    }

    if (!content.trim()) {
      return NextResponse.json(
        { success: false, error: 'Content cannot be empty.' },
        { status: 400 }
      );
    }

    // 4. Invoke Gemini
    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`;
    const prompt = `You are a world-class resume writer and ATS (Applicant Tracking System) optimization expert.
Optimize the following resume section named "${sectionName}".

Instructions:
1. **Preserve Facts**: Do not invent, fabricate, or exaggerate achievements, credentials, or work experience. Maintain backward compatibility with the user's actual history.
2. **Improve Style**: Optimize wording, grammar, professional impact, clarity, structure, and formatting (such as crisp bullet points).
3. **ATS Keywords**: Enhance keyword density and vocabulary for matching ATS search parameters.
4. **Scoring**: Evaluate the current content and assign an integer score (0-100) reflecting its quality and ATS readiness. Assign an improved score (0-100) for the optimized version.
5. **Detail Changes**: List 3 to 5 clear, bulleted improvements describing exactly what was improved.

Return a JSON object matching this schema:
{
  "optimized_content": "The optimized section text...",
  "current_score": 58,
  "improved_score": 85,
  "improvements": [
    "Used active verbs (e.g. 'Engineered', 'Orchestrated') to lead bullets.",
    "Added high-relevance ATS keywords (e.g. 'CI/CD pipeline', 'RTL design').",
    "Improved readability and formatting style."
  ]
}

Section Content to Optimize:
${content}`;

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
              optimized_content: { type: 'STRING' },
              current_score: { type: 'INTEGER' },
              improved_score: { type: 'INTEGER' },
              improvements: {
                type: 'ARRAY',
                items: { type: 'STRING' }
              }
            },
            required: ['optimized_content', 'current_score', 'improved_score', 'improvements']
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

    return NextResponse.json({
      success: true,
      data: {
        sectionName,
        original_content: content,
        optimized_content: parsedObj.optimized_content,
        current_score: parsedObj.current_score,
        improved_score: parsedObj.improved_score,
        improvements: parsedObj.improvements || []
      }
    });
  } catch (error: any) {
    console.error('Optimize POST error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
