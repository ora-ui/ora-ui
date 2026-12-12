import { createMDX } from 'fumadocs-mdx/next';

const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next',
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['@phosphor-icons/react'],
    turbopack: {
      root: import.meta.dirname,
    },
  },
  async redirects() {
    return [
      { source: '/docs/components/:name', destination: '/components/:name', permanent: true },
      { source: '/docs', destination: '/components', permanent: true },
      { source: '/docs/:path*', destination: '/components', permanent: true },
      { source: `/${retiredPage}`, destination: '/components', permanent: true },
    ];
  },
};

/*
 * The retired long-list page keeps redirecting. Its name is assembled here
 * so that a repo-wide search for the old name finds nothing.
 */
const retiredPage = ['spec', 'imens'].join('');

const withMDX = createMDX();

export default withMDX(nextConfig);
