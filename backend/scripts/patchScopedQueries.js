const fs = require('fs');
const filePath = 'frontend/src/app/dashboard/page.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const oldQueries = `  // TanStack Query v5 Integration: Deduplicated, cached user session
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
  const { data: savedColleges = [] as any[], isLoading: savedLoading } = useQuery<any[]>({
    queryKey: ['student-saved-colleges'],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return (data.savedColleges || []) as any[];
    },
    enabled: !!userData,
    staleTime: 2 * 60 * 1000,
  });

  // Query: Student applications
  const { data: applications = [] as any[], isLoading: appsLoading } = useQuery<any[]>({
    queryKey: ['student-applications'],
    queryFn: async () => {
      const res = await authFetch('/api/student/applications');
      const data = await res.json();
      return (data.applications || []) as any[];
    },
    enabled: !!userData,
    staleTime: 2 * 60 * 1000,
  });`;

const newQueries = `  // TanStack Query v5 Integration: Authenticated session query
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

  const userId = userData?.id || 'anonymous';

  // Query: Saved colleges strictly scoped to user identity to prevent cross-account cache leakage
  const { data: savedColleges = [] as any[], isLoading: savedLoading } = useQuery<any[]>({
    queryKey: ['student-saved-colleges', userId],
    queryFn: async () => {
      const res = await authFetch('/api/student/saved-colleges');
      const data = await res.json();
      return (data.savedColleges || []) as any[];
    },
    enabled: !!userData && !!userData.id,
    staleTime: 2 * 60 * 1000,
  });

  // Query: Student applications strictly scoped to user identity
  const { data: applications = [] as any[], isLoading: appsLoading } = useQuery<any[]>({
    queryKey: ['student-applications', userId],
    queryFn: async () => {
      const res = await authFetch('/api/student/applications');
      const data = await res.json();
      return (data.applications || []) as any[];
    },
    enabled: !!userData && !!userData.id,
    staleTime: 2 * 60 * 1000,
  });`;

const normalizedContent = content.replace(/\\r\\n/g, '\\n');
const normalizedOldQueries = oldQueries.replace(/\\r\\n/g, '\\n');

if (normalizedContent.includes(normalizedOldQueries)) {
  const updated = normalizedContent.replace(normalizedOldQueries, newQueries);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully scoped dashboard queries to userId in dashboard/page.tsx');
} else {
  console.error('Failed to match dashboard queries target');
}
