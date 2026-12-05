const fs = require('fs');
const filePath = 'frontend/src/app/dashboard/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldHeader = `import { authFetch } from '@/lib/authFetch';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';`;

const newHeader = `import { authFetch } from '@/lib/authFetch';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';`;

const oldFetchBlock = `  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [savedColleges, setSavedColleges] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'saved' | 'applications' | 'preferences'>('overview');

  useEffect(() => {
    Promise.all([
      authFetch('/api/auth/me').then((r) => r.json()),
      authFetch('/api/student/saved-colleges').then((r) => r.json()),
      authFetch('/api/student/applications').then((r) => r.json()),
    ])
      .then(([userData, savedData, appsData]) => {
        if (!userData.authenticated) {
          router.push('/login?returnUrl=/dashboard');
          return;
        }
        setUser(userData.user);
        setSavedColleges(savedData.savedColleges || []);
        setApplications(appsData.applications || []);
        setLoading(false);
      })
      .catch(() => {
        setLoading(false);
      });
  }, [router]);`;

const newFetchBlock = `  const router = useRouter();
  const [activeTab, setActiveTab] = useState<'overview' | 'saved' | 'applications' | 'preferences'>('overview');

  // TanStack Query v5 Integration: Deduplicated, cached user session
  const { data: userData, isLoading: userLoading } = useQuery({
    queryKey: ['student-auth-me'],
    queryFn: async () => {
      const res = await authFetch('/api/auth/me');
      const data = await res.json();
      if (!data.authenticated) {
        router.push('/login?returnUrl=/dashboard');
        return null;
      }
      return data.user;
    },
    staleTime: 3 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
  });

  // Query: Saved colleges
  const { data: savedColleges = [], isLoading: savedLoading } = useQuery({
    queryKey: ['student-saved-colleges'],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return data.savedColleges || [];
    },
    enabled: !!userData,
    staleTime: 2 * 60 * 1000,
  });

  // Query: Student applications
  const { data: applications = [], isLoading: appsLoading } = useQuery({
    queryKey: ['student-applications'],
    queryFn: async () => {
      const res = await authFetch('/api/student/applications');
      const data = await res.json();
      return data.applications || [];
    },
    enabled: !!userData,
    staleTime: 2 * 60 * 1000,
  });

  const user = userData;
  const loading = userLoading || savedLoading || appsLoading;`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldHeader = oldHeader.replace(/\\r\\n/g, '\\n');
const normalizedOldFetch = oldFetchBlock.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldHeader) && normalizedContent.includes(normalizedOldFetch)) {
  let updated = normalizedContent.replace(normalizedOldHeader, newHeader);
  updated = updated.replace(normalizedOldFetch, newFetchBlock);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully updated dashboard/page.tsx with useQuery');
} else {
  console.error('Failed to match dashboard target strings');
}
