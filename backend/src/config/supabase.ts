import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from './env';

/**
 * Public Supabase client (Anon Key) used strictly to verify incoming Bearer JWTs.
 */
export const supabasePublic: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_ANON_KEY,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

/**
 * Service Role Supabase Admin client used strictly for invite-only staff onboarding
 * (`inviteUserByEmail`, `createUser`, `getUserById`) on the Render backend.
 */
export const supabaseAdmin: SupabaseClient | null = env.SUPABASE_SERVICE_ROLE_KEY
  ? createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    })
  : null;

export function requireSupabaseAdmin(): SupabaseClient {
  if (!supabaseAdmin) {
    throw new Error(
      'SUPABASE_SERVICE_ROLE_KEY is not configured on the backend server. Required for staff invitation APIs.'
    );
  }
  return supabaseAdmin;
}
