import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOverallAnalytics } from '@/lib/services/analytics';

export const dynamic = 'force-dynamic';

/**
 * GET /api/analytics/interviews
 * Returns interview stats, types, and trends.
 */
export async function GET() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await getOverallAnalytics(supabase, user.id);
    return NextResponse.json({ trend: data.trends.interviews, stats: data.kpis.interviewsCompleted, interviews: data.interviews });
  } catch (err: any) {
    console.error('API /api/analytics/interviews error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
