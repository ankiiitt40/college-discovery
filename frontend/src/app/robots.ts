import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://colleges.thetoppercentile.co.in';

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/colleges', '/colleges/*', '/open-applications', '/cap-admissions'],
        disallow: ['/admin', '/admin/*', '/api/*'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
