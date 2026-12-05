const fs = require('fs');
const filePath = 'frontend/src/components/CommandPalette.tsx';
let content = fs.readFileSync(filePath, 'utf8');

const searchStr = '  const [dbResults, setDbResults] = useState<CommandItem[]>([]);';
const idx1 = content.indexOf(searchStr);
const endStr = '  }, [query, isOpen]);';
const idx2 = content.indexOf(endStr);

if (idx1 !== -1 && idx2 !== -1) {
  const replacement = `  const router = useRouter();

  // Load recent searches from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('ttp_recent_searches');
      if (saved) setRecentSearches(JSON.parse(saved).slice(0, 4));
    } catch {}
  }, []);

  const saveRecentSearch = (term: string) => {
    try {
      const updated = [term, ...recentSearches.filter((s) => s !== term)].slice(0, 4);
      setRecentSearches(updated);
      localStorage.setItem('ttp_recent_searches', JSON.stringify(updated));
    } catch {}
  };

  // Debounced search query fetching via TanStack Query v5 with automatic request deduplication and caching
  const [debouncedQuery, setDebouncedQuery] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 150);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: searchResponse, isLoading } = useQuery({
    queryKey: ['global-search', debouncedQuery],
    queryFn: async ({ signal }) => {
      const res = await fetch(\`/api/public/search?q=\${encodeURIComponent(debouncedQuery)}\`, {
        signal,
      });
      if (!res.ok) throw new Error('Search failed');
      return res.json();
    },
    enabled: isOpen && debouncedQuery.length > 0,
    staleTime: 60 * 1000,
    gcTime: 5 * 60 * 1000,
  });

  const dbResults: CommandItem[] = useMemo(() => {
    return (searchResponse?.results as CommandItem[]) || [];
  }, [searchResponse]);`;

  const updated = content.slice(0, idx1) + replacement + content.slice(idx2 + endStr.length);
  fs.writeFileSync(filePath, updated, 'utf8');
  console.log('Successfully updated CommandPalette.tsx');
} else {
  console.error('Could not find indices:', idx1, idx2);
}
