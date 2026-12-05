import { purgePrivateQueryCache } from '@/components/QueryProvider';

/**
 * Authenticated client-side fetch helper with:
 * 1. Explicit request deadlines (15s reads / 30s mutations) merged with caller AbortSignal
 * 2. Single-flight automatic session refresh on 401
 * 3. Automatic private TanStack Query cache purge on unrecoverable session expiry
 */
let isRefreshing = false;
let refreshSubscribers: ((refreshed: boolean) => void)[] = [];

function onRefreshed(refreshed: boolean) {
  refreshSubscribers.forEach((cb) => cb(refreshed));
  refreshSubscribers = [];
}

function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit, timeoutMs?: number): Promise<Response> {
  const method = (init?.method || 'GET').toUpperCase();
  const effectiveTimeout = timeoutMs ?? (method === 'GET' || method === 'HEAD' ? 15000 : 30000);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(new DOMException('Request timed out', 'TimeoutError')), effectiveTimeout);

  const callerSignal = init?.signal;
  if (callerSignal) {
    if (callerSignal.aborted) {
      clearTimeout(timer);
      controller.abort(callerSignal.reason);
    } else {
      callerSignal.addEventListener('abort', () => controller.abort(callerSignal.reason), { once: true });
    }
  }

  return fetch(input, { ...init, signal: controller.signal }).finally(() => clearTimeout(timer));
}

export async function authFetch(
  input: RequestInfo | URL,
  init?: RequestInit & { timeoutMs?: number }
): Promise<Response> {
  const { timeoutMs, ...fetchInit } = init || {};
  const response = await fetchWithTimeout(input, fetchInit, timeoutMs);

  if (response.status === 401 && typeof window !== 'undefined') {
    const urlStr = typeof input === 'string' ? input : input.toString();
    if (urlStr.includes('/api/auth/refresh') || urlStr.includes('/api/auth/login')) {
      return response;
    }

    if (!isRefreshing) {
      isRefreshing = true;
      try {
        const refreshRes = await fetchWithTimeout('/api/auth/refresh', { method: 'POST' }, 10000);
        const refreshed = refreshRes.ok;
        isRefreshing = false;
        onRefreshed(refreshed);

        if (refreshed) {
          return fetchWithTimeout(input, fetchInit, timeoutMs);
        } else {
          await purgePrivateQueryCache();
          if (!window.location.pathname.startsWith('/login') && !window.location.pathname.startsWith('/admin/login')) {
            window.location.href = `/login?error=session_expired`;
          }
          return response;
        }
      } catch {
        isRefreshing = false;
        onRefreshed(false);
        return response;
      }
    }

    return new Promise((resolve) => {
      const waitTimer = setTimeout(() => resolve(response), 10000);
      refreshSubscribers.push((refreshed) => {
        clearTimeout(waitTimer);
        if (refreshed) {
          resolve(fetchWithTimeout(input, fetchInit, timeoutMs));
        } else {
          resolve(response);
        }
      });
    });
  }

  return response;
}
