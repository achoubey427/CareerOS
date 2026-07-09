import { type SupabaseClient } from '@supabase/supabase-js';

/**
 * Retrieves the canonical resume analysis record for a user.
 * Serves as the single source of truth for both /dashboard and /resume/optimize.
 */
export async function getActiveResumeAnalysis(supabase: SupabaseClient, userId: string) {
  return supabase
    .from('resume_analysis')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
}
