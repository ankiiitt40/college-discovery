import 'server-only';
import crypto from 'crypto';
import { getPrivilegedServerSupabase, isSupabaseConfigured } from '../lib/supabase/serverClient';

export interface IdempotencyCheckResult {
  action: 'proceed' | 'replay' | 'conflict' | 'in_progress' | 'error';
  status?: number;
  responseBody?: any;
  message?: string;
  ownerToken?: string;
}

/**
 * Recursively canonicalizes values so nested object key ordering never
 * produces false hash mismatches or drops nested properties.
 */
export function canonicalizeJson(value: unknown): unknown {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item) => canonicalizeJson(item));
  }
  const obj = value as Record<string, unknown>;
  const sorted: Record<string, unknown> = {};
  for (const key of Object.keys(obj).sort()) {
    if (obj[key] !== undefined) {
      sorted[key] = canonicalizeJson(obj[key]);
    }
  }
  return sorted;
}

export function hashRequestPayload(payload: any): string {
  const normalized = JSON.stringify(canonicalizeJson(payload ?? null));
  return crypto.createHash('sha256').update(normalized).digest('hex');
}

/**
 * Distributed PostgreSQL Idempotency Guard.
 * Ensures concurrent duplicate clicks or network retries never produce duplicate records.
 * Rejects conflicting payload reuse with HTTP 409 Conflict and fails closed on store errors.
 */
export async function claimIdempotencyKey(params: {
  actorId: string;
  operation: string;
  idempotencyKey?: string | null;
  payload: any;
  requireKey?: boolean;
}): Promise<IdempotencyCheckResult> {
  const { actorId, operation, idempotencyKey, payload, requireKey = true } = params;
  const isProd = process.env.NODE_ENV === 'production';

  if (!idempotencyKey || idempotencyKey.trim().length < 6) {
    if (requireKey) {
      return {
        action: 'error',
        status: 400,
        message: 'Missing or invalid X-Idempotency-Key header (minimum 6 characters required).',
      };
    }
    return { action: 'proceed' };
  }

  if (!isSupabaseConfigured()) {
    if (isProd) {
      return {
        action: 'error',
        status: 503,
        message: 'Database unavailable for idempotency verification.',
      };
    }
    return { action: 'proceed' };
  }

  const supabase = getPrivilegedServerSupabase();
  const requestHash = hashRequestPayload(payload);
  const cleanKey = idempotencyKey.trim().slice(0, 128);
  const ownerToken = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  // 1. Attempt atomic insert into mutation_idempotency
  const { error: insertError } = await supabase.from('mutation_idempotency').insert({
    actor_id: actorId,
    operation,
    idempotency_key: cleanKey,
    request_hash: requestHash,
    status: 'processing',
    response_body: { ownerToken },
    updated_at: nowIso,
  });

  if (!insertError) {
    return { action: 'proceed', ownerToken };
  }

  // Missing table (migration 0006 not applied) -> fail closed in production
  if (insertError.code === '42P01' || insertError.message?.includes('does not exist')) {
    console.error('[Idempotency] mutation_idempotency table missing. Run migration 0006.');
    if (isProd || requireKey) {
      return {
        action: 'error',
        status: 503,
        message: 'Idempotency store unavailable (migration 0006 required).',
      };
    }
    return { action: 'proceed' };
  }

  // Unique constraint collision (23505) -> inspect existing entry
  if (insertError.code === '23505') {
    const { data: existing, error: selectError } = await supabase
      .from('mutation_idempotency')
      .select('request_hash, status, response_status, response_body')
      .eq('actor_id', actorId)
      .eq('operation', operation)
      .eq('idempotency_key', cleanKey)
      .maybeSingle();

    if (selectError || !existing) {
      return {
        action: 'in_progress',
        status: 409,
        message: 'Concurrent request currently processing.',
      };
    }

    if (existing.request_hash !== requestHash) {
      return {
        action: 'conflict',
        status: 409,
        message: 'Idempotency key conflict: Key reused with a different request payload.',
      };
    }

    if (existing.status === 'processing') {
      // Stale processing recovery (> 60s old): atomically transfer ownership by advancing updated_at + ownerToken
      const staleCutoff = new Date(Date.now() - 60_000).toISOString();
      const reclaimNow = new Date().toISOString();
      const { data: reclaimedStale } = await supabase
        .from('mutation_idempotency')
        .update({
          status: 'processing',
          response_status: null,
          response_body: { ownerToken },
          updated_at: reclaimNow,
        })
        .eq('actor_id', actorId)
        .eq('operation', operation)
        .eq('idempotency_key', cleanKey)
        .eq('status', 'processing')
        .lt('updated_at', staleCutoff)
        .select('id')
        .maybeSingle();

      if (reclaimedStale) {
        return { action: 'proceed', ownerToken };
      }

      return {
        action: 'in_progress',
        status: 409,
        message: 'Duplicate request ignored while original request is still processing.',
      };
    }

    if (existing.status === 'completed' && existing.response_body) {
      return {
        action: 'replay',
        status: existing.response_status || 200,
        responseBody: existing.response_body,
      };
    }

    // Atomic conditional reclaim ONLY if still 'failed' (assigns new ownerToken + advances updated_at)
    if (existing.status === 'failed') {
      const reclaimNow = new Date().toISOString();
      const { data: reclaimed, error: reclaimError } = await supabase
        .from('mutation_idempotency')
        .update({
          status: 'processing',
          response_status: null,
          response_body: { ownerToken },
          updated_at: reclaimNow,
        })
        .eq('actor_id', actorId)
        .eq('operation', operation)
        .eq('idempotency_key', cleanKey)
        .eq('status', 'failed')
        .select('id')
        .maybeSingle();

      if (reclaimError || !reclaimed) {
        return {
          action: 'in_progress',
          status: 409,
          message: 'Concurrent retry already reclaimed this idempotency key.',
        };
      }
      return { action: 'proceed', ownerToken };
    }
  }

  console.error('[Idempotency] Unexpected database error:', insertError);
  return {
    action: 'error',
    status: 503,
    message: 'Idempotency verification failed due to a database error.',
  };
}

export async function completeIdempotencyKey(params: {
  actorId: string;
  operation: string;
  idempotencyKey?: string | null;
  ownerToken: string;
  status: 'completed' | 'failed';
  responseStatus: number;
  responseBody: any;
}): Promise<void> {
  const { actorId, operation, idempotencyKey, ownerToken, status, responseStatus, responseBody } = params;
  if (!idempotencyKey || idempotencyKey.trim().length < 6 || !isSupabaseConfigured()) return;

  if (!ownerToken || ownerToken.trim().length < 10) {
    throw new Error('IDEMPOTENCY_OWNER_REQUIRED: ownerToken is mandatory for idempotency finalization.');
  }

  const supabase = getPrivilegedServerSupabase();
  const { data: updatedRows, error: updateError } = await supabase
    .from('mutation_idempotency')
    .update({
      status,
      response_status: responseStatus,
      response_body: responseBody,
      updated_at: new Date().toISOString(),
    })
    .eq('actor_id', actorId)
    .eq('operation', operation)
    .eq('idempotency_key', idempotencyKey.trim().slice(0, 128))
    .eq('status', 'processing')
    .eq('response_body->>ownerToken', ownerToken)
    .select('id');

  if (updateError) {
    console.error('[Idempotency] Failed to finalize key:', updateError.message);
    throw new Error(`IDEMPOTENCY_FINALIZE_FAILED: ${updateError.message}`);
  }
  if (!updatedRows || updatedRows.length === 0) {
    throw new Error(`IDEMPOTENCY_FINALIZE_FAILED: 0 rows updated for key ${idempotencyKey}`);
  }
}
