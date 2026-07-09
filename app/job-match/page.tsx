import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import JobMatchClient from './JobMatchClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Job Match Analyzer — Career OS',
  description: 'Evaluate your resume compatibility against target job descriptions and roles.',
};

/**
 * Job Match Server Component
 *
 * Protected page — loads user auth session and fetches resume analysis status
 * and historical job match records (capped at the latest 20 entries).
 */
export default async function JobMatchPage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login?redirectTo=/job-match');
  }

  // Fetch resume analysis status to see if a parsed resume text exists
  const { data: analysis } = await supabase
    .from('resume_analysis')
    .select('id, user_id, analysis_status, resume_file_name')
    .eq('user_id', user.id)
    .eq('analysis_status', 'completed')
    .maybeSingle();

  const hasResume = !!analysis;

  // Fetch latest 20 job matches for the user, joining their tailored resumes
  const { data: matches } = await supabase
    .from('job_matches')
    .select('*, tailored_resumes(*)')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(20);

  return (
    <JobMatchClient 
      hasResume={hasResume} 
      initialMatches={(matches as any) || []} 
      analysisId={analysis?.id}
      resumeFileName={analysis?.resume_file_name}
    />
  );
}
