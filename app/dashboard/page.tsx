import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import DashboardClient from './DashboardClient';
import { getActiveResumeAnalysis } from '@/lib/supabase/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Dashboard — Career OS',
  description: 'Your AI-powered career command center.',
};

/**
 * Dashboard Server Component
 *
 * Protected by middleware — unauthenticated users are redirected to /login.
 * Fetches the user on the server to prevent any flash of unauthenticated content.
 */
export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login');
  }

  // Fetch the corresponding profile row to get dynamic completion percentage
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // Fetch the active resume analysis report using the shared single source of truth helper
  const { data: analysis } = await getActiveResumeAnalysis(supabase, user.id);

  // Fetch the active optimized resume record
  const { data: optimizedResume } = await supabase
    .from('optimized_resumes')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  // Fetch the user's skills universe
  const { data: skills } = await supabase
    .from('user_skills')
    .select('*')
    .eq('user_id', user.id);

  // Fetch the active career roadmap
  const { data: roadmap } = await supabase
    .from('career_roadmaps')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  // Fetch the user's active job applications
  const { data: applications } = await supabase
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
      )
    `)
    .eq('user_id', user.id);

  // Fetch recent interview sessions for the interview summary widget
  const { data: interviewSessions } = await supabase
    .from('interview_sessions')
    .select('id, interview_type, difficulty, target_role, company_name, status, overall_score, created_at, completed_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(5);

  // Fetch tailored resumes
  const { data: tailoredResumes } = await supabase
    .from('tailored_resumes')
    .select(`
      *,
      job_match:job_matches (
        company_name,
        job_title
      )
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <DashboardClient
      user={user}
      profile={profile}
      analysis={analysis}
      optimizedResume={optimizedResume}
      initialSkills={skills || []}
      initialRoadmap={roadmap}
      applications={applications || []}
      interviewSessions={interviewSessions || []}
      tailoredResumes={tailoredResumes || []}
    />
  );
}
