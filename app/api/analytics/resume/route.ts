import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOverallAnalytics } from '@/lib/services/analytics';

export const dynamic = 'force-dynamic';

/**
 * GET /api/analytics/resume
 * Returns historical resume score trends.
 */
export async function GET() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await getOverallAnalytics(supabase, user.id);
    return NextResponse.json({ trend: data.trends.resume, stats: data.kpis.resumeScore });
  } catch (err: any) {
    console.error('API /api/analytics/resume error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
