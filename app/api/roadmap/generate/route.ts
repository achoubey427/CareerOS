import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { randomUUID } from 'crypto';
import {
  callGemini,
  recalculateRoadmapProgress,
  ROADMAP_SCHEMA,
  PHASE_REGEN_SCHEMA,
  RoadmapJSON,
  RoadmapPhase,
  RoadmapMetadata
} from '@/lib/gemini';

// In-memory set to prevent concurrent generation requests per user
const activeGenerations = new Set<string>();

export const dynamic = 'force-dynamic';

/**
 * POST /api/roadmap/generate
 *
 * Request Body:
 * {
 *   "target_role": string,
 *   "generated_reason"?: string,
 *   "phase_id"?: string // If provided, performs partial phase regeneration
 * }
 */
export async function POST(request: NextRequest) {
  let userId: string | null = null;
  try {
    // 1. Authenticate user
    const supabase = createClient();
    const { data: { user }, error: authErr } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json({ error: 'Authentication failed. Please sign in.' }, { status: 401 });
    }
    userId = user.id;

    // 2. Prevent concurrent duplicate requests
    if (activeGenerations.has(userId)) {
      return NextResponse.json(
        { error: 'A roadmap generation request is already in progress. Please wait for it to complete.' },
        { status: 409 }
      );
    }
    activeGenerations.add(userId);

    const body = await request.json();
    const { target_role, generated_reason, phase_id } = body;

    if (!target_role || typeof target_role !== 'string' || target_role.trim() === '') {
      return NextResponse.json({ error: 'Invalid or missing target_role.' }, { status: 400 });
    }
    const targetRole = target_role.trim();

    // 3. Query existing database context
    // a. Resume Analysis
    const { data: resumeAnalysis } = await supabase
      .from('resume_analysis')
      .select('*')
      .eq('user_id', userId)
      .eq('analysis_status', 'completed')
      .maybeSingle();

    // b. Latest Job Match
    const { data: latestJobMatch } = await supabase
      .from('job_matches')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    // c. User Skills
    const { data: userSkills } = await supabase
      .from('user_skills')
      .select('*')
      .eq('user_id', userId);

    const skillsList = userSkills || [];
    const activeSkills = skillsList.filter((s: any) => !s.is_recommended);
    const recommendedCount = skillsList.filter((s: any) => s.is_recommended).length;
    const activeSkillsCount = activeSkills.length;

    // Calculate career readiness (snapshot value for metadata)
    const careerReadiness = (activeSkillsCount + recommendedCount) > 0
      ? Math.round((activeSkillsCount / (activeSkillsCount + recommendedCount)) * 100)
      : 100;

    // Gather snapshots for AI metadata
    const metadata: RoadmapMetadata = {
      schema_version: 1,
      generated_at: new Date().toISOString(),
      model: 'gemini-2.5-flash',
      resume_score: resumeAnalysis?.resume_score ?? null,
      ats_score: resumeAnalysis?.ats_score ?? null,
      career_readiness: careerReadiness,
      resume_analysis_id: resumeAnalysis?.id ?? null,
      job_match_id: latestJobMatch?.id ?? null
    };

    // 4. Fetch the current active roadmap (if any) to check versioning / phase existence
    const { data: activeRoadmap } = await supabase
      .from('career_roadmaps')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();

    let newRoadmapJSON: RoadmapJSON;
    let nextVersion = 1;

    if (activeRoadmap) {
      nextVersion = activeRoadmap.version + 1;
    }

    if (phase_id) {
      // --- PARTIAL PHASE REGENERATION PIPELINE ---
      if (!activeRoadmap) {
        return NextResponse.json({ error: 'No active roadmap found to regenerate a phase from.' }, { status: 404 });
      }

      const currentRoadmapJSON = activeRoadmap.roadmap_json as RoadmapJSON;
      const phasesList = currentRoadmapJSON.phases || [];
      const phaseIndex = phasesList.findIndex((p: RoadmapPhase) => p.id === phase_id);

      if (phaseIndex === -1) {
        return NextResponse.json({ error: 'The specified phase_id does not exist in the active roadmap.' }, { status: 404 });
      }

      const phaseToRegen = phasesList[phaseIndex];

      // Build AI Instructions for regenerating a single phase
      const systemInstruction = `You are an expert AI Career Coach. The user wants to regenerate a single phase of their career roadmap.
You must return a single JSON object containing only the regenerated phase matching the schema.
Do not output markdown wrappers or comments.`;

      const userPrompt = `
We are regenerating a single phase within the career roadmap for the target role: "${targetRole}".
The phase to regenerate is: "${phaseToRegen.title}".

Here is the context of the other phases in the current roadmap (do not modify these, they are completed or active):
${phasesList.filter((p: RoadmapPhase) => p.id !== phase_id).map((p: RoadmapPhase) => `- ${p.title} (Progress: ${p.progress}%)`).join('\n')}

User Profile Details:
- Active Skills: ${activeSkills.map((s: any) => `${s.name} (level: ${s.level}/100)`).join(', ') || 'None'}
- Resume Analysis: ${resumeAnalysis ? `Score: ${resumeAnalysis.resume_score}, ATS: ${resumeAnalysis.ats_score}` : 'None'}
- Latest Job Application Match: ${latestJobMatch ? `Job: ${latestJobMatch.job_title}. Missing Keywords: ${latestJobMatch.missing_keywords?.join(', ')}` : 'None'}

Please generate a refreshed version of the phase "${phaseToRegen.title}" containing updated milestones (2 to 3) and tasks (3 to 5 per milestone) suited for the user. Do not generate the other phases. Only return the regenerated phase object.
`;

      const regeneratedPhaseData = await callGemini(systemInstruction, userPrompt, PHASE_REGEN_SCHEMA, true);

      // Map backend stable UUIDs onto the new phase's components
      const updatedPhase: RoadmapPhase = {
        id: phase_id, // preserve the original phase ID
        title: regeneratedPhaseData.title,
        progress: 0, // Reset progress for the regenerated phase since it is fresh
        milestones: regeneratedPhaseData.milestones.map((m: any) => ({
          id: randomUUID(),
          title: m.title,
          progress: 0,
          type: m.type,
          estimated_time: m.estimated_time,
          tasks: m.tasks.map((t: any) => ({
            id: randomUUID(),
            title: t.title,
            description: t.description,
            completed: false,
            completed_at: null,
            priority: t.priority as 'high' | 'medium' | 'low',
            estimated_time: t.estimated_time,
            related_skills: t.related_skills || [],
            resources: t.resources || [],
            notes: t.notes || ''
          }))
        }))
      };

      // Deep copy active roadmap JSON and merge in the regenerated phase
      newRoadmapJSON = JSON.parse(JSON.stringify(currentRoadmapJSON));
      newRoadmapJSON.metadata = metadata; // Update snapshot metadata
      newRoadmapJSON.phases[phaseIndex] = updatedPhase;

      // Recalculate progress for the entire roadmap
      recalculateRoadmapProgress(newRoadmapJSON);

    } else {
      // --- FULL ROADMAP GENERATION PIPELINE ---
      // Build AI Instructions for full roadmap generation
      const systemInstruction = `You are an expert AI Career Coach. Generate a highly structured, actionable career roadmap to help the user transition into or advance in their target role.
You must output a single JSON object matching the requested schema. Do not output markdown wrappers or comments.`;

      const userPrompt = `
Generate a career roadmap for the target role: "${targetRole}".
${generated_reason ? `Context/Reason for generation: "${generated_reason}"` : ''}

User Profile Details:
- Current Target Role: ${targetRole}
- Active Skills: ${activeSkills.map((s: any) => `${s.name} (level: ${s.level}/100)`).join(', ') || 'None registered'}
- Resume Analysis: ${resumeAnalysis ? `Score: ${resumeAnalysis.resume_score}/100, ATS Score: ${resumeAnalysis.ats_score}/100. Strengths: ${resumeAnalysis.strengths?.join(', ')}. Suggestions: ${resumeAnalysis.suggestions?.join(', ')}` : 'No resume analyzed yet'}
- Latest Job Application Match: ${latestJobMatch ? `Job: ${latestJobMatch.job_title} at ${latestJobMatch.company_name}. Match Score: ${latestJobMatch.match_score}%. Missing Keywords: ${latestJobMatch.missing_keywords?.join(', ')}` : 'No job matches analyzed yet'}

Please generate a roadmap with 3 to 4 sequential phases, each containing 2 to 3 milestones, and each milestone containing 3 to 5 highly actionable tasks. Each task should train some of the related skills and list structured learning resources.
`;

      const roadmapData = await callGemini(systemInstruction, userPrompt, ROADMAP_SCHEMA, false);

      // Map backend stable UUIDs onto the new roadmap components
      const structuredPhases: RoadmapPhase[] = roadmapData.phases.map((p: any) => ({
        id: randomUUID(),
        title: p.title,
        progress: 0,
        milestones: p.milestones.map((m: any) => ({
          id: randomUUID(),
          title: m.title,
          progress: 0,
          type: m.type,
          estimated_time: m.estimated_time,
          tasks: m.tasks.map((t: any) => ({
            id: randomUUID(),
            title: t.title,
            description: t.description,
            completed: false,
            completed_at: null,
            priority: t.priority as 'high' | 'medium' | 'low',
            estimated_time: t.estimated_time,
            related_skills: t.related_skills || [],
            resources: t.resources || [],
            notes: t.notes || ''
          }))
        }))
      }));

      newRoadmapJSON = {
        schema_version: 1,
        metadata,
        goal: roadmapData.goal,
        phases: structuredPhases
      };

      // Recalculate progress (initial progress will be 0%)
      recalculateRoadmapProgress(newRoadmapJSON);
    }

    // 5. Versioning and Persistence (Archive old version, insert new version)
    if (activeRoadmap) {
      // Archive the old roadmap: is_active = false, status = 'archived'
      const { error: archiveErr } = await supabase
        .from('career_roadmaps')
        .update({
          is_active: false,
          status: 'archived',
          updated_at: new Date().toISOString()
        })
        .eq('id', activeRoadmap.id);

      if (archiveErr) {
        console.error('Database Error: Failed to archive previous roadmap version', archiveErr);
        return NextResponse.json({ error: `Archiving failed: ${archiveErr.message}` }, { status: 500 });
      }
    }

    // Insert new version
    const overallProgress = newRoadmapJSON.phases.reduce((sum, p) => sum + p.progress, 0) / newRoadmapJSON.phases.length;
    const progressInt = Math.min(100, Math.max(0, Math.round(overallProgress)));

    const { data: insertedRoadmap, error: insertErr } = await supabase
      .from('career_roadmaps')
      .insert({
        user_id: userId,
        target_role: targetRole,
        title: `${targetRole} Career Roadmap`,
        roadmap_json: newRoadmapJSON,
        progress_percentage: progressInt,
        version: nextVersion,
        is_active: true,
        status: 'active',
        generated_reason: generated_reason || (phase_id ? `Regenerated phase in v${nextVersion - 1}` : 'Initial generation')
      })
      .select()
      .single();

    if (insertErr) {
      console.error('Database Error: Failed to save new roadmap version', insertErr);
      return NextResponse.json({ error: `Saving roadmap failed: ${insertErr.message}` }, { status: 500 });
    }

    return NextResponse.json({ success: true, roadmap: insertedRoadmap });

  } catch (err: any) {
    console.error('API Error: POST /api/roadmap/generate', err);
    return NextResponse.json({ error: err.message || 'Internal server error' }, { status: 500 });
  } finally {
    // 6. Release in-memory concurrency lock
    if (userId) {
      activeGenerations.delete(userId);
    }
  }
}
