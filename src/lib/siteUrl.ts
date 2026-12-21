const PRODUCTION_URL = 'https://pulselab.iiitkottayam.ac.in';

/**
 * Address that search engines should list. Vercel only hosts the test copy, so pages there still
 * name the institute's address. For links in emails, use getSiteUrl in mailer.ts.
 */
function publicSiteUrl() {
  if (!process.env.SITE_URL || process.env.VERCEL) return PRODUCTION_URL;
  try {
    return new URL(process.env.SITE_URL).origin;
  } catch {
    return PRODUCTION_URL;
  }
}

export const SITE_URL = publicSiteUrl();
