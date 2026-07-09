import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { TimelineEventType } from '@/types/application';

/**
 * POST /api/applications/[id]/events
 * Creates a new manual timeline event or checklist task.
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { id: appId } = params;
    const body = await request.json();
    const { event_type, title, description, due_at, completed = false } = body;

    if (!title?.trim()) {
      return NextResponse.json({ success: false, error: 'Event title is required.' }, { status: 400 });
    }

    // Verify application ownership
    const { data: app, error: appErr } = await supabase
      .from('applications')
      .select('id')
      .eq('id', appId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (appErr || !app) {
      return NextResponse.json({ success: false, error: 'Application not found or unauthorized.' }, { status: 404 });
    }

    const { data: event, error: insertErr } = await supabase
      .from('application_events')
      .insert({
        application_id: appId,
        event_type: (event_type || 'task') as TimelineEventType,
        title: title.trim(),
        description: description || null,
        due_at: due_at || null,
        completed,
        is_system: false
      })
      .select()
      .single();

    if (insertErr) {
      console.error('Insert event error:', insertErr);
      return NextResponse.json({ success: false, error: `Database error: ${insertErr.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, event });

  } catch (err: any) {
    console.error('Unhandled exception in POST /api/applications/[id]/events:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * PATCH /api/applications/[id]/events
 * Updates a timeline event (e.g. toggles completion or shifts dates).
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { id: appId } = params;
    const body = await request.json();
    const { event_id, title, description, due_at, completed } = body;

    if (!event_id) {
      return NextResponse.json({ success: false, error: 'Event ID (event_id) is required.' }, { status: 400 });
    }

    // Verify application ownership first
    const { data: app, error: appErr } = await supabase
      .from('applications')
      .select('id')
      .eq('id', appId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (appErr || !app) {
      return NextResponse.json({ success: false, error: 'Application not found or unauthorized.' }, { status: 404 });
    }

    // Prepare update parameters
    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (description !== undefined) updateData.description = description;
    if (due_at !== undefined) updateData.due_at = due_at;
    if (completed !== undefined) updateData.completed = completed;

    const { data: event, error: updateErr } = await supabase
      .from('application_events')
      .update(updateData)
      .eq('id', event_id)
      .eq('application_id', appId)
      .select()
      .single();

    if (updateErr) {
      console.error('Update event error:', updateErr);
      return NextResponse.json({ success: false, error: `Database error: ${updateErr.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, event });

  } catch (err: any) {
    console.error('Unhandled exception in PATCH /api/applications/[id]/events:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
