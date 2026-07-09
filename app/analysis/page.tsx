import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import AnalysisClient from './AnalysisClient';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Resume Analysis — Career OS',
  description: 'Review your resume ATS score and AI improvements audit report.',
};

/**
 * Analysis Page Server Component
 *
 * Protected page — loads user auth session and fetches resume_analysis results.
 * Redirects to /profile if no analysis report is found.
 */
export default async function AnalysisPage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login?redirectTo=/analysis');
  }

  // Fetch the active analysis record
  const { data: analysis } = await supabase
    .from('resume_analysis')
    .select('*')
    .eq('user_id', user.id)
    .single();

  // Guard: if no analysis is present, redirect to profile to enable upload
  if (!analysis) {
    redirect('/profile');
  }

  return <AnalysisClient analysis={analysis} />;
}
