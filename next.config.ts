import type { NextConfig } from 'next';

const API_INTERNAL_URL = process.env.API_INTERNAL_URL ?? 'http://localhost:4000/api/v1';

const nextConfig: NextConfig = {
  basePath: '/admin',
  reactStrictMode: true,
  poweredByHeader: false,
  // Lint runs separately (npm run lint); production installs skip ESLint.
  eslint: { ignoreDuringBuilds: true },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'same-origin' },
          { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
    ];
  },
  // The panel lives under /admin; send the bare domain there instead of showing a 404.
  async redirects() {
    return [{ source: '/', destination: '/admin', basePath: false, permanent: false }];
  },
  // Same-origin API access: the session cookie is host-only and never exposed to scripts.
  async rewrites() {
    return [{ source: '/api/v1/:path*', destination: `${API_INTERNAL_URL}/:path*`, basePath: false }];
  },
};

export default nextConfig;
