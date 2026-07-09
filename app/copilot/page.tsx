import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Metadata } from 'next';
import nextDynamic from 'next/dynamic';
import { getActiveResumeAnalysis } from '@/lib/supabase/queries';

export const dynamic = 'force-dynamic';

const CopilotClient = nextDynamic(() => import('./CopilotClient'), {
  ssr: false,
});

export const metadata: Metadata = {
  title: 'Nexus AI Copilot — Career OS',
  description: 'Discuss your career path, resume, skills, and roadmaps with your AI Copilot.',
};

/**
 * Server Component wrapper for the Copilot page.
 * Authenticates users and compiles database metrics to pass down.
 */
export default async function CopilotPage() {
  const supabase = createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    redirect('/login?redirectTo=/copilot');
  }

  // Pre-fetch all user profiles and active resume analysis
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  const { data: analysis } = await getActiveResumeAnalysis(supabase, user.id);

  // Pre-fetch active roadmap
  const { data: roadmap } = await supabase
    .from('career_roadmaps')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();

  // Pre-fetch user skills inventory
  const { data: skills = [] } = await supabase
    .from('user_skills')
    .select('*')
    .eq('user_id', user.id);

  // Pre-fetch job tracking list
  const { data: applications = [] } = await supabase
    .from('applications')
    .select('*')
    .eq('user_id', user.id);

  // Pre-fetch active chat sessions
  const { data: initialSessions = [] } = await supabase
    .from('copilot_sessions')
    .select('*')
    .eq('user_id', user.id)
    .order('updated_at', { ascending: false });

  return (
    <CopilotClient
      user={user}
      profile={profile || null}
      analysis={analysis || null}
      roadmap={roadmap || null}
      initialSkills={skills || []}
      applications={applications || []}
      initialSessions={initialSessions || []}
    />
  );
}
