import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import nextDynamic from 'next/dynamic';

export const dynamic = 'force-dynamic';

const ApplicationsClient = nextDynamic(() => import('./ApplicationsClient'), {
  ssr: false,
});

export const metadata: Metadata = {
  title: 'AI Application Tracker — Career OS',
  description: 'Track your job applications, schedule interview rounds, and leverage AI strategic prep logs.',
};

export default async function ApplicationsPage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login?redirectTo=/applications');
  }

  // 1. Fetch user's active job applications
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
      ),
      events:application_events (*)
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  // 2. Fetch user's ATS Match logs (to allow linking new applications)
  const { data: jobMatches } = await supabase
    .from('job_matches')
    .select('id, company_name, job_title, match_score, match_grade, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  // 3. Fetch user's Mock Interview sessions (to allow linking)
  const { data: interviewSessions } = await supabase
    .from('interview_sessions')
    .select('id, company_name, target_role, overall_score, completed_at, application_id')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  // 4. Fetch user's completed resume analyses (for snapshot link selector)
  const { data: resumes } = await supabase
    .from('resume_analysis')
    .select('id, resume_file_name, created_at')
    .eq('user_id', user.id)
    .eq('analysis_status', 'completed')
    .order('created_at', { ascending: false });

  return (
    <ApplicationsClient
      initialApplications={applications || []}
      jobMatches={jobMatches || []}
      interviewSessions={interviewSessions || []}
      resumes={resumes || []}
    />
  );
}
