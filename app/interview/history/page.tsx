import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import InterviewHistoryClient from './InterviewHistoryClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Interview Practice Log — Career OS',
  description: 'Detailed search, filter and audit dashboard of all historical mock interview sessions.',
};

/**
 * Server Component for the complete Interview History Log.
 */
export default async function InterviewHistoryPage() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    redirect('/login');
  }

  // Fetch the full history of interview sessions
  const { data: sessions } = await supabase
    .from('interview_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  return (
    <InterviewHistoryClient
      initialSessions={sessions || []}
    />
  );
}
