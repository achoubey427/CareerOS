import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import ProfileClient from './ProfileClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Profile — Career OS',
  description: 'Manage your professional background and profile settings.',
};

/**
 * Profile Page Server Component
 *
 * Protected page — loads user auth and queries public.profiles server-side.
 * Resolves legacy profiles gracefully if they are missing.
 */
export default async function ProfilePage() {
  const supabase = createClient();
  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    redirect('/login?redirectTo=/profile');
  }

  // Fetch profile
  let { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();

  // Guard: if profile row is missing (e.g. legacy signups), create it
  if (!profile) {
    const { data: newProfile } = await supabase
      .from('profiles')
      .insert({
        id: user.id,
        email: user.email!,
        full_name: user.user_metadata?.full_name ?? user.email!.split('@')[0],
        avatar_url: user.user_metadata?.avatar_url,
      })
      .select()
      .single();
    profile = newProfile;
  }

  return <ProfileClient user={user} profile={profile} />;
}
