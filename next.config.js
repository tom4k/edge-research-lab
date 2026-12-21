/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // News moved to the home page.
  async redirects() {
    return [{ source: '/news', destination: '/#news', permanent: false }];
  },
  // Vercel hosts the test copy of the site, which search engines must not list.
  async headers() {
    if (!process.env.VERCEL) return [];
    return [{ source: '/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] }];
  },
};

module.exports = nextConfig;
