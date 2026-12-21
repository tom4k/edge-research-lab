import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/siteUrl';

export const dynamic = 'force-dynamic';

export default function robots(): MetadataRoute.Robots {
  // Vercel hosts the test copy. Crawlers may read it, because they must see its noindex header (next.config.js) to drop it.
  if (process.env.VERCEL) return { rules: { userAgent: '*', allow: '/' } };
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/api'] },
    sitemap: `${SITE_URL}/sitemap.xml`
  };
}
