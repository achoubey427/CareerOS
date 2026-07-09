import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { ApplicationStatus, EmploymentType } from '@/types/application';

/**
 * GET /api/applications
 * Retrieves all applications for the authenticated user, joining ATS matches, interview sessions, and timeline events.
 */
export async function GET() {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const { data: applications, error: dbErr } = await supabase
      .from('applications')
      .select(`
        *,
        job_match:job_matches (
          match_score,
          match_grade
        ),
        interview_sessions (
          id,
          interview_type,
          overall_score,
          completed_at
        ),
        events:application_events (*)
      `)
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (dbErr) {
      console.error('Database query error:', dbErr);
      return NextResponse.json({ success: false, error: `Failed to fetch applications: ${dbErr.message}` }, { status: 500 });
    }

    // Sort timeline events of each application chronologically
    const sortedApps = (applications || []).map((app: any) => {
      if (app.events) {
        app.events.sort((a: any, b: any) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
      }
      return app;
    });

    return NextResponse.json({ success: true, applications: sortedApps });

  } catch (err: any) {
    console.error('Unhandled exception in GET /api/applications:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}

/**
 * POST /api/applications
 * Creates a new application. Also writes an automated "Application Created" timeline event.
 */
export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const {
      company_name,
      job_title,
      job_description,
      job_url,
      location,
      employment_type,
      salary_range,
      status = 'Wishlist',
      applied_at,
      job_match_id,
      resume_analysis_id,
      resume_snapshot_url,
      resume_snapshot_name,
      notes
    } = body;

    // Validation
    if (!company_name?.trim()) {
      return NextResponse.json({ success: false, error: 'Company name is required.' }, { status: 400 });
    }
    if (!job_title?.trim()) {
      return NextResponse.json({ success: false, error: 'Job title is required.' }, { status: 400 });
    }

    // Insert application
    const { data: app, error: insertErr } = await supabase
      .from('applications')
      .insert({
        user_id: user.id,
        company_name: company_name.trim(),
        job_title: job_title.trim(),
        job_description: job_description || null,
        job_url: job_url || null,
        location: location || null,
        employment_type: employment_type || null,
        salary_range: salary_range || null,
        status: status as ApplicationStatus,
        applied_at: applied_at || null,
        job_match_id: job_match_id || null,
        resume_analysis_id: resume_analysis_id || null,
        resume_snapshot_url: resume_snapshot_url || null,
        resume_snapshot_name: resume_snapshot_name || null,
        notes: notes || null,
        ai_recommendations: {}
      })
      .select()
      .single();

    if (insertErr) {
      console.error('Insert application error:', insertErr);
      return NextResponse.json({ success: false, error: `Failed to create application: ${insertErr.message}` }, { status: 500 });
    }

    // Insert automatic "Application Created" timeline event
    const { error: eventErr } = await supabase
      .from('application_events')
      .insert({
        application_id: app.id,
        event_type: 'system',
        title: 'Application Created',
        description: `Added to the pipeline under ${status}.`,
        is_system: true,
        completed: true
      });

    if (eventErr) {
      console.error('Insert timeline event error:', eventErr);
      // Don't fail the whole request if the log insert fails, but log it
    }

    return NextResponse.json({ success: true, application: app });

  } catch (err: any) {
    console.error('Unhandled exception in POST /api/applications:', err);
    return NextResponse.json({ success: false, error: 'Internal server error' }, { status: 500 });
  }
}
