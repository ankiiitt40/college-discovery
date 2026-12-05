import { createBrowserClient } from '@supabase/ssr';

export function getBrowserSupabase() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://lrynqefwcfiflewljmin.supabase.co';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 'dummy';
  return createBrowserClient(supabaseUrl, supabaseAnonKey);
}
