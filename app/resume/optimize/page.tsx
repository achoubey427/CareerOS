import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import nextDynamic from 'next/dynamic';
import { getActiveResumeAnalysis } from '@/lib/supabase/queries';

export const dynamic = 'force-dynamic';

const OptimizeClient = nextDynamic(() => import('./OptimizeClient'), {
  ssr: false,
});

export const metadata: Metadata = {
  title: 'AI Resume Optimizer — Career OS',
  description: 'Optimize your resume section-by-section using Gemini AI for maximum ATS readiness.',
};

export default async function ResumeOptimizePage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login?redirectTo=/resume/optimize');
  }

  // Pre-fetch the active resume analysis report using the shared single source of truth helper
  const { data: latestAnalysis } = await getActiveResumeAnalysis(supabase, user.id);

  return (
    <OptimizeClient
      user={user}
      latestAnalysis={latestAnalysis || null}
    />
  );
}
