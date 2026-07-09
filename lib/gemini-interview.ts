// Gemini Interview Helper containing prompts and structured response schemas

export const INTERVIEW_QUESTIONS_GENERATION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    questions: {
      type: 'ARRAY',
      description: 'List of generated interview questions tailored to the role, difficulty, and candidate profile.',
      items: {
        type: 'OBJECT',
        properties: {
          order_index: { type: 'INTEGER', description: '0-based index of the question in the session' },
          question_type: { 
            type: 'STRING', 
            description: 'One of: technical, behavioral, coding, debugging, architecture, system_design, hr' 
          },
          question_difficulty: {
            type: 'STRING',
            description: 'One of: easy, medium, hard'
          },
          answer_type: {
            type: 'STRING',
            description: 'One of: text, code, voice, mcq, diagram'
          },
          question_text: { type: 'STRING', description: 'The actual question prompt text' },
          expected_answer: { type: 'STRING', description: 'Key points or concepts that should be present in a ideal answer' },
          related_skills: { 
            type: 'ARRAY', 
            items: { type: 'STRING' },
            description: 'Skills from Skill Galaxy validated by this question' 
          }
        },
        required: [
          'order_index', 'question_type', 'question_difficulty', 'answer_type', 
          'question_text', 'expected_answer', 'related_skills'
        ]
      }
    }
  },
  required: ['questions']
};

export const ANSWER_EVALUATION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    score: { type: 'INTEGER', description: 'Score between 0 and 100 based on accuracy and clarity' },
    feedback: { type: 'STRING', description: 'Constructive feedback on the user\'s answer' },
    strengths: { 
      type: 'ARRAY', 
      items: { type: 'STRING' }, 
      description: 'Key strengths shown in the user\'s answer' 
    },
    improvements: { 
      type: 'ARRAY', 
      items: { type: 'STRING' }, 
      description: 'Specific areas where the user can improve' 
    },
    follow_up_question: { 
      type: 'STRING', 
      description: 'Optional follow-up question based on the user\'s response, or empty string' 
    }
  },
  required: ['score', 'feedback', 'strengths', 'improvements', 'follow_up_question']
};

export const SESSION_EVALUATION_SCHEMA = {
  type: 'OBJECT',
  properties: {
    overall_score: { type: 'INTEGER', description: 'Overall interview session score (0-100)' },
    technical_score: { type: 'INTEGER', description: 'Technical competence rating (0-100)' },
    communication_score: { type: 'INTEGER', description: 'Clarity and style rating (0-100)' },
    confidence_score: { type: 'INTEGER', description: 'Confidence level rating (0-100)' },
    problem_solving_score: { type: 'INTEGER', description: 'Analytical problem solving rating (0-100)' },
    feedback: { type: 'STRING', description: 'Comprehensive summary review of the candidate\'s performance' },
    weak_skills: { 
      type: 'ARRAY', 
      items: { type: 'STRING' }, 
      description: 'Skills requiring improvement to bridge gaps' 
    },
    strengths: { 
      type: 'ARRAY', 
      items: { type: 'STRING' }, 
      description: 'Primary strengths demonstrated throughout the interview' 
    }
  },
  required: [
    'overall_score', 'technical_score', 'communication_score', 'confidence_score', 
    'problem_solving_score', 'feedback', 'weak_skills', 'strengths'
  ]
};

/**
 * Call the Gemini developer REST API with strict JSON formatting schemas and retry capability.
 */
async function callGemini(
  systemInstruction: string,
  userPrompt: string,
  schema: any
): Promise<any> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not defined in environment variables.');
  }

  const model = 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  let attempts = 0;
  const maxAttempts = 2; // initial + 1 retry
  let lastErrorMsg = '';
  let activePrompt = userPrompt;

  while (attempts < maxAttempts) {
    attempts++;
    try {
      const payload = {
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: activePrompt
              }
            ]
          }
        ],
        systemInstruction: {
          parts: [
            {
              text: systemInstruction
            }
          ]
        },
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: schema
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
        throw new Error('Gemini API returned empty text response.');
      }

      let parsedData;
      try {
        parsedData = JSON.parse(textResponse);
      } catch (parseErr: any) {
        throw new Error(`JSON parsing failed: ${parseErr.message}`);
      }

      // Success
      return parsedData;

    } catch (err: any) {
      console.warn(`Gemini Interview attempt ${attempts} failed: ${err.message}`);
      lastErrorMsg = err.message;
      if (attempts < maxAttempts) {
        activePrompt = `${userPrompt}\n\n[WARNING] Your previous response failed with error: "${err.message}". Please strictly correct all schema errors and return valid JSON matching the exact schema definition.`;
      }
    }
  }

  throw new Error(`Gemini API generation failed after ${maxAttempts} attempts. Last error: ${lastErrorMsg}`);
}

/**
 * Generate interview questions based on session parameters and user data
 */
export async function generateInterviewQuestions(params: {
  targetRole: string;
  interviewType: 'technical' | 'behavioral' | 'system_design' | 'general';
  difficulty: 'junior' | 'mid' | 'senior' | 'lead';
  durationMinutes: number;
  companyName?: string;
  programmingLanguage?: string;
  resumeText?: string;
  jdText?: string;
  totalQuestions: number;
}): Promise<any> {
  const systemInstruction = `You are a world-class executive technical recruiter and career coach at a top-tier tech firm.
Your job is to generate a set of highly specific, realistic, and challenging interview questions for the user.
You must output a single JSON object containing a list of questions that match the schema.
Ensure questions are tailored to the type, difficulty level, and user profile information provided.
Do not output markdown codeblock wrappers or comments.`;

  const userPrompt = `
Generate mock interview questions for:
- Target Role: ${params.targetRole}
- Interview Type: ${params.interviewType}
- Difficulty: ${params.difficulty}
- Target Company: ${params.companyName || 'Not specified'}
- Programming Language: ${params.programmingLanguage || 'Not specified'}
- Number of questions to generate: ${params.totalQuestions}
${params.resumeText ? `- Candidate Resume Snapshot:\n"${params.resumeText}"\n` : ''}
${params.jdText ? `- Target Job Description Snapshot:\n"${params.jdText}"\n` : ''}

Instructions:
1. Generate exactly ${params.totalQuestions} questions.
2. The questions should be ordered sequentially starting from order_index = 0.
3. For coding types, set answer_type = 'code' or 'text'. For architecture, set to 'diagram' or 'text'. For general/behavioral, set to 'text'.
4. Set question_difficulty corresponding to the difficulty of the session (easy, medium, hard). E.g. junior sessions have mostly 'easy' and 'medium' questions; senior/lead sessions have 'medium' and 'hard' questions.
5. Identify related skills matching actual skill names from a general engineering roadmap or Skill Galaxy (e.g. "React", "TypeScript", "System Design", "SQL", "Communication").
6. Provide clear and detailed expected_answer points so the candidate can be evaluated properly.
`;

  return callGemini(systemInstruction, userPrompt, INTERVIEW_QUESTIONS_GENERATION_SCHEMA);
}

/**
 * Evaluate an individual answer submitted for a question
 */
export async function evaluateQuestionAnswer(params: {
  questionText: string;
  expectedAnswer: string;
  userAnswer: string;
  questionType: string;
  difficulty: string;
  answerType: string;
}): Promise<any> {
  const systemInstruction = `You are a critical, fair, and constructive technical interviewer.
Analyze the candidate's answer against the expected answer guide.
Score the answer between 0 and 100 based on correctness, depth, and clarity.
Provide helpful, detailed feedback, highlighting key strengths and areas of improvement.
You must output a single JSON object matching the answer evaluation schema.
Do not output markdown codeblock wrappers or comments.`;

  const userPrompt = `
Question Details:
- Question Text: "${params.questionText}"
- Expected Concepts/Points: "${params.expectedAnswer}"
- Question Type: ${params.questionType}
- Difficulty: ${params.difficulty}
- Answer Type: ${params.answerType}

Candidate's Answer:
"${params.userAnswer}"

Please evaluate and score this response. If the response is extremely short, incomplete, or off-topic, score it accordingly (lower grade) and explain why in the feedback. You can optionally write a follow-up question to nudge the user toward a complete answer.
`;

  return callGemini(systemInstruction, userPrompt, ANSWER_EVALUATION_SCHEMA);
}

/**
 * Evaluate the overall interview session
 */
export async function evaluateInterviewSession(params: {
  targetRole: string;
  interviewType: string;
  difficulty: string;
  companyName?: string;
  questions: Array<{
    question_text: string;
    question_type: string;
    question_difficulty: string;
    user_answer: string | null;
    feedback: string | null;
    score: number | null;
    strengths: string[];
    improvements: string[];
  }>;
}): Promise<any> {
  const systemInstruction = `You are the lead panel interviewer conducting the post-interview debrief.
Compile the scores from the individual questions and generate a comprehensive summary of the candidate's overall performance.
Formulate overall ratings (out of 100) for different performance categories: technical capability, communication, confidence, and problem-solving, plus an overall average score.
Recommend specific weak skill names to study and strengths shown.
You must output a single JSON object matching the session evaluation schema.
Do not output markdown codeblock wrappers or comments.`;

  const questionsFormatted = params.questions.map((q, idx) => `
Question #${idx + 1} (${q.question_type}, Difficulty: ${q.question_difficulty}):
- Text: "${q.question_text}"
- Candidate Answer: "${q.user_answer || 'No answer provided'}"
- Score: ${q.score !== null ? `${q.score}/100` : 'Not graded'}
- Feedback: "${q.feedback || 'None'}"
- Strengths: ${JSON.stringify(q.strengths || [])}
- Improvements: ${JSON.stringify(q.improvements || [])}
`).join('\n');

  const userPrompt = `
Mock Interview Session:
- Target Role: ${params.targetRole}
- Interview Type: ${params.interviewType}
- Difficulty Level: ${params.difficulty}
- Target Company: ${params.companyName || 'Not specified'}

Individual Question Graded Results:
${questionsFormatted}

Please perform the overall session evaluation. List the weak skills and strengths as arrays of strings. Make sure the overall_score makes sense given the individual question scores.
`;

  return callGemini(systemInstruction, userPrompt, SESSION_EVALUATION_SCHEMA);
}
