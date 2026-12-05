'use client';

import React, { useState } from 'react';
import { QueryClient, QueryClientProvider, Query } from '@tanstack/react-query';

// Singleton query client reference for private cache isolation on logout / account switch
let globalQueryClient: QueryClient | null = null;

export function getGlobalQueryClient(): QueryClient | null {
  return globalQueryClient;
}

function isPrivateQuery(query: Query): boolean {
  const firstKey = query.queryKey[0];
  if (typeof firstKey !== 'string') return false;
  return (
    firstKey === 'admin' ||
    firstKey === 'student' ||
    firstKey.startsWith('student-') ||
    firstKey.startsWith('admin-') ||
    firstKey === 'apply-prefill-me'
  );
}

/**
 * Safely cancels in-flight private requests and removes user-specific/admin cached queries
 * while preserving public unauthenticated caches (such as search, colleges, and timelines).
 */
export async function purgePrivateQueryCache(): Promise<void> {
  if (!globalQueryClient) return;

  await globalQueryClient.cancelQueries({ predicate: isPrivateQuery });
  globalQueryClient.removeQueries({ predicate: isPrivateQuery });
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(() => {
    const client = new QueryClient({
      defaultOptions: {
        queries: {
          staleTime: 5 * 60 * 1000, // 5 minutes fresh
          gcTime: 10 * 60 * 1000, // 10 minutes cache garbage collection
          refetchOnWindowFocus: false,
          retry: (failureCount, error: any) => {
            if (error?.status === 401 || error?.status === 403) return false;
            return failureCount < 1;
          },
        },
      },
    });
    globalQueryClient = client;
    return client;
  });

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}
