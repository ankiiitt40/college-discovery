import { MetadataRoute } from 'next';
import { getAllCollegesAsync } from '@backend/services/adminCmsService';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://colleges.thetoppercentile.co.in';
  let colleges: any[] = [];
  try {
    colleges = await getAllCollegesAsync();
  } catch (err) {
    colleges = [];
  }

  const collegeRoutes = colleges.map((college) => ({
    url: `${baseUrl}/colleges/${college.slug}`,
    lastModified: new Date(college.updated_at || Date.now()),
    changeFrequency: 'weekly' as const,
    priority: 0.8,
  }));

  return [
    {
      url: `${baseUrl}/colleges`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1.0,
    },
    {
      url: `${baseUrl}/open-applications`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/cap-admissions`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...collegeRoutes,
  ];
}
