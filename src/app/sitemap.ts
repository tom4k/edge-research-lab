import type { MetadataRoute } from 'next';
import { getLabData } from '@/lib/getLabData';
import { getNavItems } from '@/lib/navigation';
import { SITE_URL } from '@/lib/siteUrl';

// Read on each request, so it follows Page Activation in the console.
export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Without a database, getLabData returns the default content, so this still lists the standard pages.
  const { settings } = await getLabData();
  return [{ url: `${SITE_URL}/` }, ...getNavItems(settings.activePages).map(({ href }) => ({ url: `${SITE_URL}${href}` }))];
}
