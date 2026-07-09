import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { ApplicationStatus } from '@/types/application';

/**
 * PATCH /api/applications/[id]
 * Updates core fields. Detects status transitions to write automated timeline logs.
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

    // 1. Fetch current application state
    const { data: currentApp, error: fetchErr } = await supabase
      .from('applications')
      .select('*')
      .eq('id', appId)
      .eq('user_id', user.id)
      .maybeSingle();

    if (fetchErr || !currentApp) {
      return NextResponse.json({ success: false, error: 'Application not found.' }, { status: 404 });
    }

    const {
      company_name,
      job_title,
      job_description,
      job_url,
      location,
      employment_type,
      salary_range,
      status,
      applied_at,
      job_match_id,
      resume_analysis_id,
      resume_snapshot_url,
      resume_snapshot_name,
      notes,
      linked_interview_ids // Array of interview_session IDs to associate
    } = body;

    // 2. Prepare update data
    const updateData: any = {};
    if (company_name !== undefined) updateData.company_name = company_name.trim();
    if (job_title !== undefined) updateData.job_title = job_title.trim();
    if (job_description !== undefined) updateData.job_description = job_description;
    if (job_url !== undefined) updateData.job_url = job_url;
    if (location !== undefined) updateData.location = location;
    if (employment_type !== undefined) updateData.employment_type = employment_type;
    if (salary_range !== undefined) updateData.salary_range = salary_range;
    if (status !== undefined) updateData.status = status as ApplicationStatus;
    if (applied_at !== undefined) updateData.applied_at = applied_at;
    if (job_match_id !== undefined) updateData.job_match_id = job_match_id;
    if (resume_analysis_id !== undefined) updateData.resume_analysis_id = resume_analysis_id;
    if (resume_snapshot_url !== undefined) updateData.resume_snapshot_url = resume_snapshot_url;
    if (resume_snapshot_name !== undefined) updateData.resume_snapshot_name = resume_snapshot_name;
    if (notes !== undefined) updateData.notes = notes;

    // 3. Perform update
    const { data: updatedApp, error: updateErr } = await supabase
      .from('applications')
      .update(updateData)
      .eq('id', appId)
      .eq('user_id', user.id)
      .select()
      .single();

    if (updateErr) {
      console.error('Update application error:', updateErr);
      return NextResponse.json({ success: false, error: `Failed to update application: ${updateErr.message}` }, { status: 500 });
    }

    // 4. Log status transitions
    if (status && status !== currentApp.status) {
      await supabase
        .from('application_events')
        .insert({
          application_id: appId,
          event_type: 'system',
          title: 'Status Changed',
          description: `Moved from ${currentApp.status} to ${status}.`,
          is_system: true,
          completed: true
        });

      // Special case: transitioned to Offer
      if (status === 'Offer') {
        await supabase
          .from('application_events')
          .insert({
            application_id: appId,
            event_type: 'system',
            title: 'Offer Added',
            description: `Congratulations! Received offer details from ${updatedApp.company_name}.`,
            is_system: true,
            completed: true
          });
      }
    }

    // 5. Manage associated interview sessions if provided
    if (linked_interview_ids !== undefined && Array.isArray(linked_interview_ids)) {
      // De-associate old sessions
      await supabase
        .from('interview_sessions')
        .update({ application_id: null })
        .eq('application_id', appId);

      if (linked_interview_ids.length > 0) {
        // Associate new sessions
        const { error: assocErr } = await supabase
          .from('interview_sessions')
          .update({ application_id: appId })
          .in('id', linked_interview_ids);

        if (assocErr) {
          console.error('Failed to link interview sessions:', assocErr);
        } else {
          // Log automated event for linked interview
          await supabase
            .from('application_events')
            .insert({
              application_id: appId,
              event_type: 'system',
              title: 'Interview Linked',
              description: `Associated ${linked_interview_ids.length} mock interview session(s) with this role.`,
              is_system: true,
              completed: true
            });
        }
      }
    }

    return NextResponse.json({ success: true, application: updatedApp });

  } catch (err: any) {
    console.error('Unhandled exception in PATCH /api/applications/[id]:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * DELETE /api/applications/[id]
 * Deletes the specified application record.
 */
export async function DELETE(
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

    const { error: deleteErr } = await supabase
      .from('applications')
      .delete()
      .eq('id', appId)
      .eq('user_id', user.id);

    if (deleteErr) {
      console.error('Delete application error:', deleteErr);
      return NextResponse.json({ success: false, error: `Failed to delete application: ${deleteErr.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true });

  } catch (err: any) {
    console.error('Unhandled exception in DELETE /api/applications/[id]:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
