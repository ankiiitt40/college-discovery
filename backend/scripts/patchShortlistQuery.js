const fs = require('fs');
const filePath = 'frontend/src/app/dashboard/shortlist/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldImports = `import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';`;

const newImports = `import { authFetch } from '@/lib/authFetch';

import React, { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';`;

const oldState = `export default function StudentShortlistPage() {
  const [shortlist, setShortlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    fetchSavedColleges();
  }, []);

  const fetchSavedColleges = async () => {
    setLoading(true);
    try {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      if (data.savedColleges || data.saved) {
        setShortlist(data.savedColleges || data.saved);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };`;

const newState = `export default function StudentShortlistPage() {
  const queryClient = useQueryClient();
  const [shareLink, setShareLink] = useState<string | null>(null);
  const [shareId, setShareId] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [notes, setNotes] = useState<Record<string, string>>({});

  // TanStack Query: Cached & deduplicated shortlist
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

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldImports = oldImports.replace(/\\r\\n/g, '\\n');
const normalizedOldState = oldState.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldImports) && normalizedContent.includes(normalizedOldState)) {
  let updated = normalizedContent.replace(normalizedOldImports, newImports);
  updated = updated.replace(normalizedOldState, newState);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully updated shortlist/page.tsx with useQuery and useMutation');
} else {
  console.error('Failed to match shortlist target strings');
}
