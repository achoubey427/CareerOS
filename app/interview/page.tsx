import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import InterviewClient from './InterviewClient';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'AI Interview Coach — Career OS',
  description: 'Interactive, real-time mock interviews with detailed feedback, category scoring, and Skill Galaxy integrations.',
};

/**
 * AI Interview Coach main page.
 * Protected by middleware. Fetches user details, past sessions, and active roadmap.
 */
export default async function InterviewPage() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    redirect('/login');
  }

  // Fetch the active career roadmap to pre-fill target roles or link to milestones
  const { data: roadmap } = await supabase
    .from('career_roadmaps')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  // Fetch past interview history list
  const { data: sessions } = await supabase
    .from('interview_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  // Fetch the latest resume analysis to grab resume snapshot
  const { data: resumeAnalysis } = await supabase
    .from('resume_analysis')
    .select('*')
    .eq('user_id', user.id)
    .eq('analysis_status', 'completed')
    .maybeSingle();

  return (
    <InterviewClient
      initialSessions={sessions || []}
      activeRoadmap={roadmap}
      resumeAnalysis={resumeAnalysis}
    />
  );
}
