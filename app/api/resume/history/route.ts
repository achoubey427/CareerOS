import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/resume/history
 * Returns the section optimization history log.
 *
 * POST /api/resume/history
 * Inserts a new accepted optimization entry into history.
 */

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { data: history, error: fetchErr } = await supabase
      .from('resume_optimization_history')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (fetchErr) {
      return NextResponse.json({ success: false, error: fetchErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: history });
  } catch (error: any) {
    console.error('History GET error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { sectionName, originalContent, optimizedContent, currentScore, improvedScore, improvements } = body;

    if (!sectionName || typeof originalContent !== 'string' || typeof optimizedContent !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Missing required fields (sectionName, originalContent, optimizedContent)' },
        { status: 400 }
      );
    }

    const { data: newEntry, error: insertErr } = await supabase
      .from('resume_optimization_history')
      .insert({
        user_id: user.id,
        section_name: sectionName,
        original_content: originalContent,
        optimized_content: optimizedContent,
        current_score: currentScore,
        improved_score: improvedScore,
        improvements: improvements || []
      })
      .select('*')
      .single();

    if (insertErr) {
      return NextResponse.json({ success: false, error: insertErr.message }, { status: 500 });
    }

    // Sync overall resume_score and ats_score in resume_analysis table
    const { data: latestAnalysis, error: fetchAnalysisErr } = await supabase
      .from('resume_analysis')
      .select('user_id, resume_score, ats_score')
      .eq('user_id', user.id)
      .eq('analysis_status', 'completed')
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (fetchAnalysisErr) {
      return NextResponse.json({ success: false, error: `Failed to fetch analysis metadata: ${fetchAnalysisErr.message}` }, { status: 500 });
    }

    if (latestAnalysis) {
      const delta = (improvedScore || 0) - (currentScore || 0);
      const baseResume = latestAnalysis.resume_score || 0;
      const baseAts = latestAnalysis.ats_score || 0;

      const newResume = baseResume === 0 ? (improvedScore || 0) : Math.min(100, Math.max(0, baseResume + delta));
      const newAts = baseAts === 0 ? (improvedScore || 0) : Math.min(100, Math.max(0, baseAts + delta));

      const { error: updateErr } = await supabase
        .from('resume_analysis')
        .update({
          resume_score: newResume,
          ats_score: newAts
        })
        .eq('user_id', user.id);

      if (updateErr) {
        return NextResponse.json({ success: false, error: `Failed to sync overall metrics: ${updateErr.message}` }, { status: 500 });
      }
    } else {
      // If no analysis exists, seed a new one
      const { error: insertAnalysisErr } = await supabase
        .from('resume_analysis')
        .insert({
          user_id: user.id,
          analysis_status: 'completed',
          resume_score: improvedScore || 0,
          ats_score: improvedScore || 0,
          resume_file_name: 'Scratch Resume Workspace'
        });

      if (insertAnalysisErr) {
        return NextResponse.json({ success: false, error: `Failed to seed scratch metrics: ${insertAnalysisErr.message}` }, { status: 500 });
      }
    }

    return NextResponse.json({ success: true, data: newEntry });
  } catch (error: any) {
    console.error('History POST error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
