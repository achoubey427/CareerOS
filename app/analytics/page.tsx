import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import AnalyticsClient from './AnalyticsClient';
import { getOverallAnalytics } from '@/lib/services/analytics';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Career Analytics — Career OS',
  description: 'Track your professional growth, historical performance KPIs, and productivity intelligence.',
};

/**
 * Analytics Server Component
 *
 * Protected route pre-loading user status and analytics trend history on the server.
 */
export default async function AnalyticsPage() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    redirect('/login');
  }

  // Fetch profiles to render standard headers
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // Load consolidated analytics, trends, and productivity scores
  const analytics = await getOverallAnalytics(supabase, user.id);

  return (
    <AnalyticsClient
      user={user}
      profile={profile}
      analytics={analytics}
    />
  );
}
