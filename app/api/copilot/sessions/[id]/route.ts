import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

interface RouteContext {
  params: {
    id: string;
  };
}

/**
 * GET /api/copilot/sessions/[id]
 * Fetch message history for a given session.
 */
export async function GET(request: NextRequest, { params }: RouteContext) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Fetch session first to verify ownership
  const { data: session, error: sessionErr } = await supabase
    .from('copilot_sessions')
    .select('user_id')
    .eq('id', params.id)
    .single();

  if (sessionErr || !session || session.user_id !== user.id) {
    return NextResponse.json({ error: 'Session not found or access denied' }, { status: 404 });
  }

  // Fetch messages ordered oldest first for conversational flow
  const { data: messages, error: messagesErr } = await supabase
    .from('copilot_messages')
    .select('*')
    .eq('session_id', params.id)
    .order('created_at', { ascending: true });

  if (messagesErr) {
    return NextResponse.json({ error: messagesErr.message }, { status: 500 });
  }

  return NextResponse.json(messages || []);
}

/**
 * PATCH /api/copilot/sessions/[id]
 * Rename a chat session.
 */
export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const title = body.title?.trim();

  if (!title) {
    return NextResponse.json({ error: 'Missing title parameter' }, { status: 400 });
  }

  const { data: session, error } = await supabase
    .from('copilot_sessions')
    .update({ title })
    .eq('id', params.id)
    .eq('user_id', user.id)
    .select()
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json(session);
}

/**
 * DELETE /api/copilot/sessions/[id]
 * Delete a chat session (cascade triggers cleanup of messages in DB).
 */
export async function DELETE(request: NextRequest, { params }: RouteContext) {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { error } = await supabase
    .from('copilot_sessions')
    .delete()
    .eq('id', params.id)
    .eq('user_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
