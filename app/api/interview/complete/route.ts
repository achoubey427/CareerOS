import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getInterviewProvider } from '@/lib/interview/provider';

export const dynamic = 'force-dynamic';

/**
 * POST /api/interview/complete
 * 
 * Ends a mock interview session, pulls all session questions/answers, 
 * asks Gemini to evaluate the overall session, and saves the final score,
 * sub-scores, strengths, weaknesses, and feedback summary.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const { session_id, actual_duration_minutes } = body;

    if (!session_id || typeof session_id !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid session_id.' }, { status: 400 });
    }

    // 1. Fetch the interview session
    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', session_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (sessionErr) {
      console.error('Database Error: Failed to fetch interview session', sessionErr);
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }

    if (!session) {
      return NextResponse.json({ error: 'Interview session access denied or session not found.' }, { status: 403 });
    }

    // 2. Fetch all questions to aggregate them
    const { data: questions, error: questionsErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', session.id)
      .order('order_index', { ascending: true });

    if (questionsErr) {
      console.error('Database Error: Failed to fetch session questions', questionsErr);
      return NextResponse.json({ error: questionsErr.message }, { status: 500 });
    }

    // 3. Evaluate session via the active interview provider
    const provider = getInterviewProvider();
    let sessionEvaluation;
    try {
      sessionEvaluation = await provider.generateFeedback({
        targetRole: session.target_role,
        interviewType: session.interview_type,
        difficulty: session.difficulty,
        companyName: session.company_name || undefined,
        questions: (questions ?? []).map(q => ({
          question_text: q.question_text,
          question_type: q.question_type,
          question_difficulty: q.question_difficulty,
          user_answer: q.user_answer,
          feedback: q.feedback,
          score: q.score,
          strengths: q.strengths ?? [],
          improvements: q.improvements ?? [],
        }))
      });
    } catch (providerErr: any) {
      console.error('Interview Provider Error [generateFeedback]:', providerErr);
      return NextResponse.json({ error: `AI provider failed to evaluate session: ${providerErr.message}` }, { status: 502 });
    }

    // 4. Determine duration updates
    let finalDuration = session.actual_duration_minutes || 0;
    if (actual_duration_minutes !== undefined) {
      const minutes = parseInt(actual_duration_minutes);
      if (!isNaN(minutes) && minutes >= 0) {
        finalDuration = minutes;
      }
    } else {
      // Fallback: estimate based on timestamps
      const start = session.started_at ? new Date(session.started_at).getTime() : Date.now();
      const end = Date.now();
      finalDuration = Math.max(1, Math.round((end - start) / 60000));
    }

    // 5. Update the session row with final scores and set status to completed
    const { data: completedSession, error: updateSessionErr } = await supabase
      .from('interview_sessions')
      .update({
        status: 'completed',
        actual_duration_minutes: finalDuration,
        overall_score: sessionEvaluation.overall_score,
        technical_score: sessionEvaluation.technical_score,
        communication_score: sessionEvaluation.communication_score,
        confidence_score: sessionEvaluation.confidence_score,
        problem_solving_score: sessionEvaluation.problem_solving_score,
        feedback: sessionEvaluation.feedback,
        weak_skills: sessionEvaluation.weak_skills || [],
        strengths: sessionEvaluation.strengths || [],
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('id', session.id)
      .select()
      .single();

    if (updateSessionErr) {
      console.error('Database Error: Failed to save session evaluation', updateSessionErr);
      return NextResponse.json({ error: `Failed to complete session: ${updateSessionErr.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, session: completedSession });
  } catch (err: any) {
    console.error('API Error: POST /api/interview/complete', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
