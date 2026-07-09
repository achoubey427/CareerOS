import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/roadmap
 * Fetch the active roadmap (is_active = true) for the authenticated user.
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { data: roadmap, error: dbErr } = await supabase
      .from('career_roadmaps')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (dbErr) {
      console.error('Database Error: Failed to fetch active roadmap', dbErr);
      return NextResponse.json({ error: dbErr.message }, { status: 500 });
    }

    if (!roadmap) {
      return NextResponse.json({ error: 'No active roadmap found.' }, { status: 404 });
    }

    return NextResponse.json(roadmap);
  } catch (err: any) {
    console.error('API Error: GET /api/roadmap', err);
    return NextResponse.json({ error: err.message || 'Server error' }, { status: 500 });
  }
}
