/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // News moved to the home page.
  async redirects() {
    return [{ source: '/news', destination: '/#news', permanent: false }];
  },
};

module.exports = nextConfig;
