import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { recalculateRoadmapProgress, RoadmapJSON } from '@/lib/gemini';

export const dynamic = 'force-dynamic';

/**
 * PATCH /api/roadmap/task
 *
 * Request Body:
 * {
 *   "taskId": string,
 *   "completed": boolean,
 *   "notes"?: string,
 *   "updatedAt": string // ISO string of the roadmap's updated_at value for optimistic lock check
 * }
 */
export async function PATCH(request: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }

    const body = await request.json();
    const { taskId, completed, notes, updatedAt } = body;

    if (!taskId || typeof taskId !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid taskId.' }, { status: 400 });
    }
    if (completed === undefined || typeof completed !== 'boolean') {
      return NextResponse.json({ error: 'Missing or invalid completed state.' }, { status: 400 });
    }
    if (!updatedAt || typeof updatedAt !== 'string') {
      return NextResponse.json({ error: 'Missing or invalid updatedAt timestamp for optimistic lock.' }, { status: 400 });
    }

    // 2. Fetch active roadmap
    const { data: activeRoadmap, error: fetchErr } = await supabase
      .from('career_roadmaps')
      .select('*')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .maybeSingle();

    if (fetchErr) {
      console.error('Database Error: Failed to fetch active roadmap', fetchErr);
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    if (!activeRoadmap) {
      return NextResponse.json({ error: 'No active roadmap found.' }, { status: 404 });
    }

    // 3. Optimistic Lock Check
    const dbTime = new Date(activeRoadmap.updated_at).getTime();
    const clientTime = new Date(updatedAt).getTime();

    // Check difference allowing for minor parsing differences (less than 1ms difference is identical)
    if (Math.abs(dbTime - clientTime) > 0) {
      return NextResponse.json(
        { error: 'The roadmap has been updated in another session. Please refresh your page and try again.' },
        { status: 409 }
      );
    }

    // 4. Traverse and locate the task
    const roadmapJSON = JSON.parse(JSON.stringify(activeRoadmap.roadmap_json)) as RoadmapJSON;
    let taskFound = false;

    for (let p = 0; p < roadmapJSON.phases.length; p++) {
      const phase = roadmapJSON.phases[p];
      for (let m = 0; m < phase.milestones.length; m++) {
        const milestone = phase.milestones[m];
        for (let t = 0; t < milestone.tasks.length; t++) {
          const task = milestone.tasks[t];
          if (task.id === taskId) {
            task.completed = completed;
            task.completed_at = completed ? new Date().toISOString() : null;
            if (notes !== undefined) {
              task.notes = notes;
            }
            taskFound = true;
            break;
          }
        }
        if (taskFound) break;
      }
      if (taskFound) break;
    }

    if (!taskFound) {
      return NextResponse.json({ error: 'The specified taskId was not found in the active roadmap.' }, { status: 404 });
    }

    // 5. Recalculate progress values
    recalculateRoadmapProgress(roadmapJSON);

    const overallProgress = roadmapJSON.phases.reduce((sum, p) => sum + p.progress, 0) / roadmapJSON.phases.length;
    const progressInt = Math.min(100, Math.max(0, Math.round(overallProgress)));

    // 6. Update database with database-level optimistic locking check
    const { data: updatedRoadmap, error: updateErr } = await supabase
      .from('career_roadmaps')
      .update({
        roadmap_json: roadmapJSON,
        progress_percentage: progressInt,
        updated_at: new Date().toISOString()
      })
      .eq('id', activeRoadmap.id)
      .eq('updated_at', activeRoadmap.updated_at)
      .select()
      .single();

    if (updateErr) {
      console.error('Database Error: Failed to update task status', updateErr);
      // Check for code/message indicating that no rows matched (which occurs on concurrency mismatch)
      if (updateErr.code === 'PGRST116') {
        return NextResponse.json(
          { error: 'The roadmap has been updated in another session. Please refresh your page and try again.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: updateErr.message }, { status: 500 });
    }

    if (!updatedRoadmap) {
      return NextResponse.json(
        { error: 'Concurrency conflict occurred. Please reload and try again.' },
        { status: 409 }
      );
    }

    return NextResponse.json({ success: true, roadmap: updatedRoadmap });

  } catch (err: any) {
    console.error('API Error: PATCH /api/roadmap/task', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  }
}
