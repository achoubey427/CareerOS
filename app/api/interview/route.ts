import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getInterviewProvider } from '@/lib/interview/provider';

export const dynamic = 'force-dynamic';

/**
 * GET /api/interview
 * 
 * If ?id=... query parameter is provided:
 *   Fetch a single interview session along with its questions.
 * Otherwise:
 *   Fetch all past interview sessions for the authenticated user.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      // Fetch single session
      const { data: session, error: sessionErr } = await supabase
        .from('interview_sessions')
        .select('*')
        .eq('id', id)
        .eq('user_id', user.id)
        .maybeSingle();

      if (sessionErr) {
        console.error('Database Error: Failed to fetch interview session', sessionErr);
        return NextResponse.json({ error: sessionErr.message }, { status: 500 });
      }

      if (!session) {
        return NextResponse.json({ error: 'Interview session not found.' }, { status: 404 });
      }

      // Fetch questions in order
      const { data: questions, error: questionsErr } = await supabase
        .from('interview_questions')
        .select('*')
        .eq('session_id', id)
        .order('order_index', { ascending: true });

      if (questionsErr) {
        console.error('Database Error: Failed to fetch session questions', questionsErr);
        return NextResponse.json({ error: questionsErr.message }, { status: 500 });
      }

      return NextResponse.json({ session, questions });
    } else {
      // Fetch history list
      const { data: sessions, error: sessionsErr } = await supabase
        .from('interview_sessions')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (sessionsErr) {
        console.error('Database Error: Failed to fetch interview history', sessionsErr);
        return NextResponse.json({ error: sessionsErr.message }, { status: 500 });
      }

      return NextResponse.json({ sessions });
    }
  } catch (err: any) {
    console.error('API Error: GET /api/interview', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}

/**
 * POST /api/interview
 * 
 * Creates a new mock interview session, generates tailored questions using Gemini,
 * and inserts both into the database.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const {
      interview_type,
      target_role,
      difficulty,
      duration_minutes,
      company_name,
      programming_language,
      roadmap_id,
      phase_id,
      milestone_id,
      job_description_snapshot
    } = body;

    // Validation
    if (!interview_type || !['technical', 'behavioral', 'system_design', 'general'].includes(interview_type)) {
      return NextResponse.json({ error: 'Invalid or missing interview_type.' }, { status: 400 });
    }
    if (!target_role || typeof target_role !== 'string' || target_role.trim() === '') {
      return NextResponse.json({ error: 'Invalid or missing target_role.' }, { status: 400 });
    }
    if (!difficulty || !['junior', 'mid', 'senior', 'lead'].includes(difficulty)) {
      return NextResponse.json({ error: 'Invalid or missing difficulty.' }, { status: 400 });
    }
    const duration = parseInt(duration_minutes);
    if (isNaN(duration) || duration <= 0) {
      return NextResponse.json({ error: 'Duration must be a positive integer.' }, { status: 400 });
    }

    // Determine number of questions: 15 mins -> 3 questions, 30 mins -> 5 questions, else 8 questions
    let totalQuestions = 5;
    if (duration <= 15) {
      totalQuestions = 3;
    } else if (duration <= 30) {
      totalQuestions = 5;
    } else {
      totalQuestions = 8;
    }

    // Fetch user's Resume Analysis context
    const { data: resumeAnalysis } = await supabase
      .from('resume_analysis')
      .select('resume_text')
      .eq('user_id', user.id)
      .eq('analysis_status', 'completed')
      .maybeSingle();

    // Call provider to generate tailored questions
    const provider = getInterviewProvider();
    let generatedData;
    try {
      generatedData = await provider.generateQuestion({
        targetRole: target_role.trim(),
        interviewType: interview_type,
        difficulty,
        durationMinutes: duration,
        companyName: company_name ? company_name.trim() : undefined,
        programmingLanguage: programming_language ? programming_language.trim() : undefined,
        resumeText: resumeAnalysis?.resume_text || undefined,
        jdText: job_description_snapshot || undefined,
        totalQuestions
      });
    } catch (providerErr: any) {
      console.error('Interview Provider Error [generateQuestion]:', providerErr);
      return NextResponse.json({ error: `AI provider failed to generate questions: ${providerErr.message}` }, { status: 502 });
    }

    const generatedQuestions = generatedData?.questions || [];
    if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
      return NextResponse.json({ error: 'Gemini did not return any questions matching the schema.' }, { status: 502 });
    }

    // 1. Create the session row
    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .insert({
        user_id: user.id,
        roadmap_id: roadmap_id || null,
        phase_id: phase_id || null,
        milestone_id: milestone_id || null,
        interview_type,
        target_role: target_role.trim(),
        company_name: company_name ? company_name.trim() : null,
        programming_language: programming_language ? programming_language.trim() : null,
        difficulty,
        duration_minutes: duration,
        actual_duration_minutes: 0,
        status: 'in_progress',
        total_questions: generatedQuestions.length,
        answered_questions: 0,
        model_used: 'gemini-2.5-flash',
        prompt_version: 1,
        job_description_snapshot: job_description_snapshot || null,
        started_at: new Date().toISOString()
      })
      .select()
      .single();

    if (sessionErr) {
      console.error('Database Error: Failed to insert interview session', sessionErr);
      return NextResponse.json({ error: `Failed to create session: ${sessionErr.message}` }, { status: 500 });
    }

    // 2. Insert questions
    const questionsToInsert = generatedQuestions.map((q: any) => ({
      session_id: session.id,
      order_index: q.order_index,
      question_type: q.question_type,
      question_difficulty: q.question_difficulty || 'medium',
      answer_type: q.answer_type || 'text',
      question_text: q.question_text,
      expected_answer: q.expected_answer || null,
      strengths: [],
      improvements: [],
      related_skills: q.related_skills || []
    }));

    const { data: insertedQuestions, error: questionsErr } = await supabase
      .from('interview_questions')
      .insert(questionsToInsert)
      .select();

    if (questionsErr) {
      console.error('Database Error: Failed to insert interview questions', questionsErr);
      // Clean up orphaned session
      await supabase.from('interview_sessions').delete().eq('id', session.id);
      return NextResponse.json({ error: `Failed to create questions: ${questionsErr.message}` }, { status: 500 });
    }

    // Return the created session and list of questions sorted by order_index
    const sortedQuestions = (insertedQuestions || []).sort((a: any, b: any) => a.order_index - b.order_index);

    return NextResponse.json({ session, questions: sortedQuestions });
  } catch (err: any) {
    console.error('API Error: POST /api/interview', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
