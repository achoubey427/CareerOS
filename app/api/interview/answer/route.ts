import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getInterviewProvider } from '@/lib/interview/provider';

export const dynamic = 'force-dynamic';

/**
 * POST /api/interview/answer
 * 
 * Submits an answer for a specific question, calls Gemini to evaluate it,
 * saves the evaluation result, and increments the session's answered count.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const { question_id, user_answer, actual_duration_minutes } = body;

    if (!question_id || typeof question_id !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid question_id.' }, { status: 400 });
    }
    if (user_answer === undefined || typeof user_answer !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid user_answer.' }, { status: 400 });
    }

    // 1. Fetch the question
    const { data: question, error: questionErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('id', question_id)
      .maybeSingle();

    if (questionErr) {
      console.error('Database Error: Failed to fetch question', questionErr);
      return NextResponse.json({ error: questionErr.message }, { status: 500 });
    }

    if (!question) {
      return NextResponse.json({ error: 'Question not found.' }, { status: 404 });
    }

    // 2. Fetch the parent session to verify ownership and state
    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', question.session_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (sessionErr) {
      console.error('Database Error: Failed to fetch interview session', sessionErr);
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }

    if (!session) {
      return NextResponse.json({ error: 'Interview session access denied or session not found.' }, { status: 403 });
    }

    if (session.status === 'completed' || session.status === 'cancelled' || session.status === 'abandoned') {
      return NextResponse.json({ error: `Cannot submit answer. Session status is '${session.status}'.` }, { status: 400 });
    }

    // 3. Evaluate the user's answer via the active provider
    const provider = getInterviewProvider();
    let evaluation;
    try {
      evaluation = await provider.evaluateAnswer({
        questionText: question.question_text,
        expectedAnswer: question.expected_answer || '',
        userAnswer: user_answer.trim(),
        questionType: question.question_type,
        difficulty: question.question_difficulty,
        answerType: question.answer_type
      });
    } catch (providerErr: any) {
      console.error('Interview Provider Error [evaluateAnswer]:', providerErr);
      return NextResponse.json({ error: `AI provider failed to evaluate answer: ${providerErr.message}` }, { status: 502 });
    }

    // 4. Update the question row with answer and evaluation details
    const { data: updatedQuestion, error: updateQuestionErr } = await supabase
      .from('interview_questions')
      .update({
        user_answer: user_answer.trim(),
        score: evaluation.score,
        feedback: evaluation.feedback,
        strengths: evaluation.strengths || [],
        improvements: evaluation.improvements || [],
        follow_up_question: evaluation.follow_up_question || null,
        updated_at: new Date().toISOString()
      })
      .eq('id', question.id)
      .select()
      .single();

    if (updateQuestionErr) {
      console.error('Database Error: Failed to update question evaluation', updateQuestionErr);
      return NextResponse.json({ error: `Failed to save answer evaluation: ${updateQuestionErr.message}` }, { status: 500 });
    }

    // 5. Recalculate answered questions count for the session
    const { count, error: countErr } = await supabase
      .from('interview_questions')
      .select('*', { count: 'exact', head: true })
      .eq('session_id', session.id)
      .not('user_answer', 'is', null);

    if (countErr) {
      console.error('Database Error: Failed to recount answered questions', countErr);
    }

    const answeredCount = count || 0;

    // 6. Update session tracking stats
    const sessionUpdates: any = {
      answered_questions: answeredCount,
      updated_at: new Date().toISOString()
    };

    if (actual_duration_minutes !== undefined) {
      const minutes = parseInt(actual_duration_minutes);
      if (!isNaN(minutes) && minutes >= 0) {
        sessionUpdates.actual_duration_minutes = minutes;
      }
    }

    // If all questions are answered, does it automatically complete?
    // We let the user finish or click a "Finish Interview" button, which calls /api/interview/complete.
    // So we don't force complete it here, but we update status if it was still 'pending' to 'in_progress'
    if (session.status === 'pending') {
      sessionUpdates.status = 'in_progress';
    }

    const { error: updateSessionErr } = await supabase
      .from('interview_sessions')
      .update(sessionUpdates)
      .eq('id', session.id);

    if (updateSessionErr) {
      console.error('Database Error: Failed to update session answered count', updateSessionErr);
    }

    return NextResponse.json({ success: true, question: updatedQuestion, evaluation });
  } catch (err: any) {
    console.error('API Error: POST /api/interview/answer', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
