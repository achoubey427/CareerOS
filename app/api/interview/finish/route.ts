import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getInterviewProvider } from '@/lib/interview/provider';

export const dynamic = 'force-dynamic';

/**
 * POST /api/interview/finish
 *
 * Ends a mock interview session. Aggregates all question answers,
 * invokes the active provider to evaluate overall performance,
 * then persists final scores back to the session row.
 *
 * This is the canonical "finish" endpoint. The legacy
 * POST /api/interview/complete continues to work for backwards-compat.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: 'Authentication failed. Please sign in.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { session_id, actual_duration_minutes } = body;

    if (!session_id || typeof session_id !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid session_id.' }, { status: 400 });
    }

    // ── Fetch and verify session ─────────────────────────────────────
    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', session_id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (sessionErr) {
      console.error('DB Error: POST /api/interview/finish - session', sessionErr);
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }
    if (!session) {
      return NextResponse.json(
        { error: 'Interview session not found or access denied.' },
        { status: 403 }
      );
    }
    if (session.status === 'completed') {
      // Idempotent — return the already-completed session
      return NextResponse.json({ success: true, session });
    }

    // ── Fetch questions ──────────────────────────────────────────────
    const { data: questions, error: questionsErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', session.id)
      .order('order_index', { ascending: true });

    if (questionsErr) {
      console.error('DB Error: POST /api/interview/finish - questions', questionsErr);
      return NextResponse.json({ error: questionsErr.message }, { status: 500 });
    }

    // ── AI overall evaluation ────────────────────────────────────────
    const provider = getInterviewProvider();
    let evaluation;
    try {
      evaluation = await provider.generateFeedback({
        targetRole: session.target_role,
        interviewType: session.interview_type,
        difficulty: session.difficulty,
        companyName: session.company_name ?? undefined,
        questions: (questions ?? []).map(q => ({
          question_text: q.question_text,
          question_type: q.question_type,
          question_difficulty: q.question_difficulty,
          user_answer: q.user_answer,
          feedback: q.feedback,
          score: q.score,
          strengths: q.strengths ?? [],
          improvements: q.improvements ?? [],
        })),
      });
    } catch (providerErr: any) {
      console.error('Interview Provider Error [generateFeedback]:', providerErr);
      return NextResponse.json(
        { error: `AI provider failed to evaluate session: ${providerErr.message}` },
        { status: 502 }
      );
    }

    // ── Compute duration ─────────────────────────────────────────────
    let finalDuration = session.actual_duration_minutes ?? 0;
    if (actual_duration_minutes !== undefined) {
      const mins = parseInt(actual_duration_minutes, 10);
      if (!isNaN(mins) && mins >= 0) finalDuration = mins;
    } else {
      const start = session.started_at ? new Date(session.started_at).getTime() : Date.now();
      finalDuration = Math.max(1, Math.round((Date.now() - start) / 60000));
    }

    // ── Persist final scores ─────────────────────────────────────────
    const { data: completedSession, error: updateErr } = await supabase
      .from('interview_sessions')
      .update({
        status: 'completed',
        actual_duration_minutes: finalDuration,
        overall_score: evaluation.overall_score,
        technical_score: evaluation.technical_score,
        communication_score: evaluation.communication_score,
        confidence_score: evaluation.confidence_score,
        problem_solving_score: evaluation.problem_solving_score,
        feedback: evaluation.feedback,
        weak_skills: evaluation.weak_skills ?? [],
        strengths: evaluation.strengths ?? [],
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', session.id)
      .select()
      .single();

    if (updateErr) {
      console.error('DB Error: POST /api/interview/finish - update session', updateErr);
      return NextResponse.json(
        { error: `Failed to save evaluation: ${updateErr.message}` },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true, session: completedSession });
  } catch (err: any) {
    console.error('API Error: POST /api/interview/finish', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
