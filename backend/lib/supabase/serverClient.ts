import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Returns true if real, non-placeholder Supabase credentials are present.
 */
export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
  return Boolean(
    url &&
    key &&
    !url.includes('placeholder') &&
    !url.includes('your-project') &&
    !key.includes('placeholder') &&
    !key.includes('your-service-role')
  );
}

/**
 * Creates a fresh, request-scoped Supabase client using the public ANON key.
 * Strictly isolated per request — never shares a singleton or service-role privileges.
 * Used for user authentication (signIn, signUp, getUser) and RLS-enforced queries.
 */
export function createRequestAuthClient(accessToken?: string): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

  if (!supabaseUrl || !anonKey) {
    throw new Error(
      'DATABASE_CONFIGURATION_ERROR: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required.'
    );
  }

  return createClient(supabaseUrl, anonKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
    ...(accessToken
      ? {
          global: {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          },
        }
      : {}),
  });
}

/**
 * Creates a fresh, isolated privileged Supabase client backed by SUPABASE_SERVICE_ROLE_KEY.
 * Must ONLY be used for verified administrative database/auth-admin operations.
 * Never cached as a shared singleton to prevent cross-request state leakage.
 */
export function getPrivilegedServerSupabase(): SupabaseClient {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

  if (!isSupabaseConfigured()) {
    throw new Error(
      'DATABASE_CONFIGURATION_ERROR: Supabase credentials are not configured or still set to placeholder in frontend/.env.local. ' +
      'Please configure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to connect to your live database.'
    );
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
