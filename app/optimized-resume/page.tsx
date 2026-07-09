import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import dynamic from 'next/dynamic';

const OptimizedClient = dynamic(() => import('./OptimizedClient'), {
  ssr: false,
});
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'AI Resume Optimization — Career OS',
  description: 'Compare your original resume side-by-side with your AI-optimized version.',
};

/**
 * Optimized Resume Server Component
 *
 * Protected page — loads user auth session and fetches optimized_resumes results.
 * Redirects to /analysis if no optimized record is found.
 */
export default async function OptimizedResumePage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login?redirectTo=/optimized-resume');
  }

  // Fetch the active optimized resume record
  const { data: optimizedRecord } = await supabase
    .from('optimized_resumes')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle();

  // Guard: if no optimized resume is present, redirect to analysis
  if (!optimizedRecord) {
    redirect('/analysis');
  }

  return <OptimizedClient data={optimizedRecord} />;
}
