export const queryKeys = {
  public: {
    search: (q: string) => ['global-search', q] as const,
    timeline: (year: string) => ['admission-timeline', year] as const,
    campaigns: (collegeId?: string) => ['public-campaigns', collegeId || 'all'] as const,
  },
  student: {
    me: () => ['student-auth-me'] as const,
    savedColleges: (userId: string) => ['student-saved-colleges', userId] as const,
    trackedApps: (userId: string) => ['student-applications', userId] as const,
    submittedApps: (userId: string) => ['student-submitted-applications', userId] as const,
  },
  admin: {
    me: () => ['admin', 'auth-me'] as const,
    overview: (actorId: string = 'anon') => ['admin', actorId, 'overview'] as const,
    colleges: (summary: boolean = true, actorId: string = 'anon', includeArchived: boolean = true) =>
      ['admin', actorId, 'colleges', summary ? 'summary' : 'full', includeArchived ? 'with-archived' : 'active'] as const,
    users: (search: string = '', role: string = 'ALL', actorId: string = 'anon') =>
      ['admin', actorId, 'users', search, role] as const,
    leads: (actorId: string = 'anon') => ['admin', actorId, 'leads'] as const,
    tickers: (actorId: string = 'anon') => ['admin', actorId, 'tickers'] as const,
    auditLogs: (actorId: string = 'anon') => ['admin', actorId, 'audit_logs'] as const,
    cms: (slug: string = 'home', actorId: string = 'anon') => ['admin', actorId, 'cms', slug] as const,
    applications: (filters: Record<string, any>, actorId: string = 'anon') =>
      ['admin', actorId, 'applications', filters] as const,
  },
};
