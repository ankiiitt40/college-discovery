const fs = require('fs');
const filePath = 'frontend/src/app/dashboard/shortlist/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldHeader = `import { authFetch } from '@/lib/authFetch';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';`;

const newHeader = `import { authFetch } from '@/lib/authFetch';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { purgePrivateQueryCache } from '@/components/QueryProvider';`;

const oldQuery = `  // TanStack Query: Cached & deduplicated shortlist
  const { data: shortlist = [], isLoading: loading, refetch: fetchSavedColleges } = useQuery({
    queryKey: ['student-saved-colleges'],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return (data.savedColleges || data.saved || []) as any[];
    },
    staleTime: 2 * 60 * 1000,
  });

  // TanStack Mutation: Remove college from shortlist with cache invalidation
  const removeMutation = useMutation({
    mutationFn: async (collegeId: string) => {
      const res = await authFetch(\`/api/student/saved-colleges?id=\${encodeURIComponent(collegeId)}\`, {
        method: 'DELETE',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-saved-colleges'] });
    },
  });`;

const newQuery = `  // Query: Student session to scope shortlist queries
  const { data: userSession } = useQuery({
    queryKey: ['student-auth-me'],
    queryFn: async () => {
      const res = await authFetch('/api/auth/me');
      return res.json();
    },
    staleTime: 3 * 60 * 1000,
  });

  const userId = userSession?.user?.id || 'anonymous';

  // TanStack Query: User-scoped cached & deduplicated shortlist
  const { data: shortlist = [], isLoading: loading, refetch: fetchSavedColleges } = useQuery({
    queryKey: ['student-saved-colleges', userId],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return (data.savedColleges || data.saved || []) as any[];
    },
    enabled: !!userSession?.authenticated,
    staleTime: 2 * 60 * 1000,
  });

  // TanStack Mutation: Remove college from shortlist with user-scoped cache invalidation
  const removeMutation = useMutation({
    mutationFn: async (collegeId: string) => {
      const res = await authFetch(\`/api/student/saved-colleges?id=\${encodeURIComponent(collegeId)}\`, {
        method: 'DELETE',
      });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-saved-colleges', userId] });
    },
  });`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldHeader = oldHeader.replace(/\\r\\n/g, '\\n');
const normalizedOldQuery = oldQuery.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldHeader) && normalizedContent.includes(normalizedOldQuery)) {
  let updated = normalizedContent.replace(normalizedOldHeader, newHeader);
  updated = updated.replace(normalizedOldQuery, newQuery);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully scoped shortlist query to user identity in shortlist/page.tsx');
} else {
  console.error('Failed to match shortlist target in shortlist/page.tsx');
}
