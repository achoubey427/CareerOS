import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/interview/history
 *
 * Returns the authenticated user's full interview history,
 * ordered most-recent first. Supports optional ?limit=N query param.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: 'Authentication failed. Please sign in.' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const limitParam = searchParams.get('limit');
    const limit = limitParam ? Math.min(parseInt(limitParam, 10), 100) : 50;

    const { data: sessions, error: sessionsErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(isNaN(limit) || limit <= 0 ? 50 : limit);

    if (sessionsErr) {
      console.error('DB Error: GET /api/interview/history', sessionsErr);
      return NextResponse.json({ error: sessionsErr.message }, { status: 500 });
    }

    // Aggregate summary statistics
    const completedSessions = (sessions ?? []).filter(s => s.status === 'completed');
    const totalCompleted = completedSessions.length;
    const averageScore =
      totalCompleted > 0
        ? Math.round(
            completedSessions.reduce((sum, s) => sum + (s.overall_score ?? 0), 0) /
              totalCompleted
          )
        : null;

    const typeCounts: Record<string, number> = {};
    for (const s of sessions ?? []) {
      typeCounts[s.interview_type] = (typeCounts[s.interview_type] ?? 0) + 1;
    }

    return NextResponse.json({
      sessions: sessions ?? [],
      summary: {
        total: sessions?.length ?? 0,
        completed: totalCompleted,
        averageScore,
        typeCounts,
      },
    });
  } catch (err: any) {
    console.error('API Error: GET /api/interview/history', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
