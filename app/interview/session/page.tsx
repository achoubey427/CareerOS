import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import InterviewSessionClient from './InterviewSessionClient';

export const metadata: Metadata = {
  title: 'Active Session — AI Interview Coach',
  description: 'Interactive mock interview prep session workspace with real-time feedback.',
};

interface SessionPageProps {
  searchParams: {
    id?: string;
  };
}

/**
 * Server page routing for active mock interview prep workspace.
 * Validates session ID and verifies ownership.
 */
export default async function InterviewSessionPage({ searchParams }: SessionPageProps) {
  const sessionId = searchParams.id;
  if (!sessionId) {
    redirect('/interview');
  }

  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    redirect('/login');
  }

  // Fetch the session details
  const { data: session } = await supabase
    .from('interview_sessions')
    .select('*')
    .eq('id', sessionId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!session) {
    redirect('/interview');
  }

  // Fetch the roadmap if linked to session
  let roadmap = null;
  if (session.roadmap_id) {
    const { data: rm } = await supabase
      .from('career_roadmaps')
      .select('*')
      .eq('id', session.roadmap_id)
      .maybeSingle();
    roadmap = rm;
  }

  // Fetch the questions in order
  const { data: questions } = await supabase
    .from('interview_questions')
    .select('*')
    .eq('session_id', sessionId)
    .order('order_index', { ascending: true });

  return (
    <InterviewSessionClient
      initialSession={session}
      initialQuestions={questions || []}
      roadmap={roadmap}
    />
  );
}
