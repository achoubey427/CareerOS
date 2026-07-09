import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { getOverallAnalytics } from '@/lib/services/analytics';

export const dynamic = 'force-dynamic';

/**
 * GET /api/analytics/ats
 * Returns historical ATS alignment score trends.
 */
export async function GET() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const data = await getOverallAnalytics(supabase, user.id);
    return NextResponse.json({ trend: data.trends.ats, stats: data.kpis.atsScore });
  } catch (err: any) {
    console.error('API /api/analytics/ats error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
