import { unstable_cache } from 'next/cache';
import { CollegeWithDetails } from '@shared/types/database.types';
import { getAllCollegesAsync } from '@backend/services/adminCmsService';

export { BENCHMARK_COLLEGES } from '@backend/services/collegeService';

const getCachedPublishedColleges = unstable_cache(
  async () => {
    const list = await getAllCollegesAsync(false);
    return list.filter((c) => c.status === 'published');
  },
  ['public-published-colleges'],
  { revalidate: 120, tags: ['public-colleges'] }
);

export async function getColleges(): Promise<CollegeWithDetails[]> {
  try {
    return await getCachedPublishedColleges();
  } catch (err) {
    console.warn('Error in getColleges():', err);
    return [];
  }
}

export async function getCollegeBySlug(slug: string): Promise<CollegeWithDetails | null> {
  const colleges = await getColleges();
  return colleges.find((c) => c.slug === slug && c.status === 'published') || null;
}
