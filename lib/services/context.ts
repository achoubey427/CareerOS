import { type SupabaseClient } from '@supabase/supabase-js';
import { getActiveResumeAnalysis } from '@/lib/supabase/queries';

export interface CareerContext {
  profile: any;
  analysis: any;
  skills: any[];
  activeRoadmap: any;
  applications: any[];
  metrics: {
    resumeScore: number | null;
    atsScore: number | null;
    activeSkillsCount: number;
    recommendedSkillsCount: number;
    careerReadiness: number;
    roadmapProgress: number;
    totalApplications: number;
    applicationStatuses: Record<string, number>;
  };
}

/**
 * Compiles the user's comprehensive CareerOS context.
 * Serves as the single source of truth for the AI Copilot.
 */
export async function buildCareerContext(supabase: SupabaseClient, userId: string): Promise<CareerContext> {
  // 1. Fetch Profile
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  // 2. Fetch Active Resume Analysis using standard helper
  const { data: analysis } = await getActiveResumeAnalysis(supabase, userId);

  // 3. Fetch Skills
  const { data: skills = [] } = await supabase
    .from('user_skills')
    .select('*')
    .eq('user_id', userId);

  // 4. Fetch Active Roadmap
  const { data: roadmap } = await supabase
    .from('career_roadmaps')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle();

  // 5. Fetch Applications
  const { data: applications = [] } = await supabase
    .from('applications')
    .select('*')
    .eq('user_id', userId);

  // Calculate Metrics
  const activeSkillsCount = (skills || []).filter((s) => !s.is_recommended).length;
  const recommendedCount = (skills || []).filter((s) => s.is_recommended).length;
  const careerReadiness = (activeSkillsCount + recommendedCount) > 0
    ? Math.round((activeSkillsCount / (activeSkillsCount + recommendedCount)) * 100)
    : 100;

  const appStatuses: Record<string, number> = {};
  if (applications) {
    applications.forEach((app) => {
      appStatuses[app.status] = (appStatuses[app.status] || 0) + 1;
    });
  }

  return {
    profile: profile || null,
    analysis: analysis || null,
    skills: skills || [],
    activeRoadmap: roadmap || null,
    applications: applications || [],
    metrics: {
      resumeScore: analysis?.resume_score ?? null,
      atsScore: analysis?.ats_score ?? null,
      activeSkillsCount,
      recommendedSkillsCount: recommendedCount,
      careerReadiness,
      roadmapProgress: roadmap?.progress_percentage ?? 0,
      totalApplications: applications?.length ?? 0,
      applicationStatuses: appStatuses
    }
  };
}
