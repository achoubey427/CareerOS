import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface RouteParams {
  params: { id: string };
}

/**
 * GET /api/interview/session/[id]
 *
 * Fetches a single interview session and all its questions,
 * returning typed structured data.
 */
export async function GET(_request: NextRequest, { params }: RouteParams) {
  try {
    const { id } = params;
    if (!id || typeof id !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid session id.' }, { status: 400 });
    }

    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { error: 'Authentication failed. Please sign in.' },
        { status: 401 }
      );
    }

    // Fetch the session (RLS ensures user owns it)
    const { data: session, error: sessionErr } = await supabase
      .from('interview_sessions')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .maybeSingle();

    if (sessionErr) {
      console.error('DB Error: GET /api/interview/session/[id] - session fetch', sessionErr);
      return NextResponse.json({ error: sessionErr.message }, { status: 500 });
    }
    if (!session) {
      return NextResponse.json(
        { error: 'Interview session not found or access denied.' },
        { status: 404 }
      );
    }

    // Fetch questions ordered by index
    const { data: questions, error: questionsErr } = await supabase
      .from('interview_questions')
      .select('*')
      .eq('session_id', id)
      .order('order_index', { ascending: true });

    if (questionsErr) {
      console.error('DB Error: GET /api/interview/session/[id] - questions fetch', questionsErr);
      return NextResponse.json({ error: questionsErr.message }, { status: 500 });
    }

    return NextResponse.json({ session, questions: questions ?? [] });
  } catch (err: any) {
    console.error('API Error: GET /api/interview/session/[id]', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
