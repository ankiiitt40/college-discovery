import 'server-only';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '../lib/supabase/serverClient';

// In-memory fallback is restricted strictly to local development
const localFallbackMap = new Map<string, { count: number; resetAt: number }>();

/**
 * Atomic Distributed Rate Limiter
 * 
 * Uses PostgreSQL stored procedure `check_and_consume_rate_limit`
 * to perform an atomic upsert + check in a single database roundtrip,
 * eliminating the race-condition window of SELECT-then-INSERT.
 */
export async function checkDistributedRateLimit(
  identifier: string,
  maxRequests: number = 5,
  windowSeconds: number = 60
): Promise<{ allowed: boolean; remaining: number; errorUnavailable?: boolean }> {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isSupabaseConfigured()) {
    if (isProd) {
      // In production, missing database connectivity must fail closed
      throw new Error('RATE_LIMITER_ERROR: Distributed rate limiter requires database connectivity in production.');
    }
    // Local development fallback
    const now = Date.now();
    const windowMs = windowSeconds * 1000;
    const record = localFallbackMap.get(identifier);
    if (!record || now > record.resetAt) {
      localFallbackMap.set(identifier, { count: 1, resetAt: now + windowMs });
      return { allowed: true, remaining: maxRequests - 1 };
    }
    if (record.count >= maxRequests) {
      return { allowed: false, remaining: 0 };
    }
    record.count += 1;
    return { allowed: true, remaining: maxRequests - record.count };
  }

  try {
    const supabase = getPrivilegedServerSupabase();
    const rateLimitKey = `rl:${identifier}`;

    // Invoke atomic PostgreSQL function
    const { data, error } = await supabase.rpc('check_and_consume_rate_limit', {
      p_key: rateLimitKey,
      p_max_requests: maxRequests,
      p_window_seconds: windowSeconds,
    });

    if (error) {
      console.error('PostgreSQL rate limit function error:', error);
      if (isProd) {
        return { allowed: false, remaining: 0, errorUnavailable: true };
      }
      return { allowed: true, remaining: 1 };
    }

    if (
      data &&
      data.length > 0 &&
      typeof data[0].allowed === 'boolean' &&
      typeof data[0].remaining === 'number' &&
      Number.isInteger(data[0].remaining) &&
      data[0].remaining >= 0 &&
      data[0].remaining <= maxRequests
    ) {
      return {
        allowed: data[0].allowed,
        remaining: data[0].remaining,
      };
    }

    // Fail closed on empty/malformed RPC response in production
    if (isProd) {
      return { allowed: false, remaining: 0, errorUnavailable: true };
    }
    return { allowed: true, remaining: 1 };
  } catch (err) {
    console.error('Error invoking atomic rate limiter:', err);
    if (isProd) {
      return { allowed: false, remaining: 0, errorUnavailable: true };
    }
    return { allowed: true, remaining: 1 };
  }
}
