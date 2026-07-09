import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getInterviewProvider } from '@/lib/interview/provider';

export const dynamic = 'force-dynamic';

/**
 * POST /api/interview/start
 *
 * Starts a new AI Interview session. Validates input, calls the active
 * interview provider to generate tailored questions, and persists both
 * the session and questions to the database.
 *
 * This is the canonical "start" endpoint. The legacy POST /api/interview
 * continues to work for backwards-compat.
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
      job_description_snapshot,
    } = body;

    // ── Input Validation ─────────────────────────────────────────────
    const validTypes = ['technical', 'behavioral', 'system_design', 'general'];
    if (!interview_type || !validTypes.includes(interview_type)) {
      return NextResponse.json({ error: 'Invalid or missing interview_type.' }, { status: 400 });
    }
    if (!target_role || typeof target_role !== 'string' || !target_role.trim()) {
      return NextResponse.json({ error: 'Invalid or missing target_role.' }, { status: 400 });
    }
    const validDifficulties = ['junior', 'mid', 'senior', 'lead'];
    if (!difficulty || !validDifficulties.includes(difficulty)) {
      return NextResponse.json({ error: 'Invalid or missing difficulty.' }, { status: 400 });
    }
    const duration = parseInt(duration_minutes, 10);
    if (isNaN(duration) || duration <= 0) {
      return NextResponse.json({ error: 'Duration must be a positive integer.' }, { status: 400 });
    }

    // Derive question count from duration
    let totalQuestions = 5;
    if (duration <= 15) totalQuestions = 3;
    else if (duration <= 30) totalQuestions = 5;
    else totalQuestions = 8;

    // ── Fetch Resume Context ─────────────────────────────────────────
    const { data: resumeAnalysis } = await supabase
      .from('resume_analysis')
      .select('resume_text')
      .eq('user_id', user.id)
      .eq('analysis_status', 'completed')
      .maybeSingle();

    // ── Generate Questions via Provider ──────────────────────────────
    const provider = getInterviewProvider();
    let generatedResult;

    try {
      generatedResult = await provider.generateQuestion({
        targetRole: target_role.trim(),
        interviewType: interview_type,
        difficulty,
        durationMinutes: duration,
        totalQuestions,
        companyName: company_name?.trim() || undefined,
        programmingLanguage: programming_language?.trim() || undefined,
        resumeText: resumeAnalysis?.resume_text || undefined,
        jdText: job_description_snapshot || undefined,
      });
    } catch (providerErr: any) {
      console.error('Interview Provider Error [generateQuestion]:', providerErr);
      return NextResponse.json(
        { error: `AI provider failed to generate questions: ${providerErr.message}` },
        { status: 502 }
      );
    }

    const generatedQuestions = generatedResult?.questions ?? [];
    if (!Array.isArray(generatedQuestions) || generatedQuestions.length === 0) {
      return NextResponse.json(
        { error: 'AI provider returned no questions. Please try again.' },
        { status: 502 }
      );
    }

    // ── Persist Session ──────────────────────────────────────────────
    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .insert({
        user_id: user.id,
        roadmap_id: roadmap_id || null,
        phase_id: phase_id || null,
        milestone_id: milestone_id || null,
        interview_type,
        target_role: target_role.trim(),
        company_name: company_name?.trim() || null,
        programming_language: programming_language?.trim() || null,
        difficulty,
        duration_minutes: duration,
        actual_duration_minutes: 0,
        status: 'in_progress',
        total_questions: generatedQuestions.length,
        answered_questions: 0,
        model_used: 'gemini-2.5-flash',
        prompt_version: 1,
        job_description_snapshot: job_description_snapshot || null,
        started_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (sessionErr || !session) {
      console.error('DB Error: Failed to insert interview_sessions', sessionErr);
      return NextResponse.json(
        { error: `Failed to create session: ${sessionErr?.message ?? 'unknown error'}` },
        { status: 500 }
      );
    }

    // ── Persist Questions ────────────────────────────────────────────
    const questionsToInsert = generatedQuestions.map((q) => ({
      session_id: session.id,
      order_index: q.order_index,
      question_type: q.question_type,
      question_difficulty: q.question_difficulty || 'medium',
      answer_type: q.answer_type || 'text',
      question_text: q.question_text,
      expected_answer: q.expected_answer || null,
      strengths: [],
      improvements: [],
      related_skills: q.related_skills || [],
    }));

    const { data: insertedQuestions, error: questionsErr } = await supabase
      .from('interview_questions')
      .insert(questionsToInsert)
      .select();

    if (questionsErr) {
      console.error('DB Error: Failed to insert interview_questions', questionsErr);
      // Clean up orphaned session on partial failure
      await supabase.from('interview_sessions').delete().eq('id', session.id);
      return NextResponse.json(
        { error: `Failed to create questions: ${questionsErr.message}` },
        { status: 500 }
      );
    }

    const sortedQuestions = (insertedQuestions ?? []).sort(
      (a, b) => a.order_index - b.order_index
    );

    return NextResponse.json({ session, questions: sortedQuestions }, { status: 201 });
  } catch (err: any) {
    console.error('API Error: POST /api/interview/start', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
