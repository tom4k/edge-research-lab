import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/siteUrl';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  // Vercel hosts the test copy of the site.
  if (process.env.VERCEL) return { rules: { userAgent: '*', disallow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
    sitemap: `${SITE_URL}/sitemap.xml`
  };
}
