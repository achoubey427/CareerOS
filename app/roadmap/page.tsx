import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import RoadmapClient from './RoadmapClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Career Roadmap — Career OS',
  description: 'Your custom phase-by-phase learning path and career milestones checklist.',
};

/**
 * Roadmap Page Router
 * Protected by middleware. Renders the RoadmapClient layout.
 */
export default async function RoadmapPage() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    redirect('/login');
  }

  // Fetch the active career roadmap
  const { data: roadmap } = await supabase
    .from('career_roadmaps')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  // Fetch the latest resume analysis
  const { data: analysis } = await supabase
    .from('resume_analysis')
    .select('*')
    .eq('user_id', user.id)
    .eq('analysis_status', 'completed')
    .maybeSingle();

  // Fetch the latest job match
  const { data: latestJobMatch } = await supabase
    .from('job_matches')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  // Fetch the user's skills universe
  const { data: skills } = await supabase
    .from('user_skills')
    .select('*')
    .eq('user_id', user.id);

  return (
    <RoadmapClient
      initialRoadmap={roadmap}
      latestResumeAnalysis={analysis}
      latestJobMatch={latestJobMatch}
      initialSkills={skills || []}
    />
  );
}
