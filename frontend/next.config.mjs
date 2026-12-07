/** @type {import('next').NextConfig} */

// URL of the deployed FastAPI project (no trailing slash).
// Local default matches `uvicorn main:app --port 8000`.
const BACKEND_URL = (process.env.BACKEND_URL || 'http://127.0.0.1:8000').replace(/\/+$/, '');

const nextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,

  // The browser only ever talks to this app (same origin). /api/* is proxied
  // to the FastAPI service, so no CORS configuration is needed.
  async rewrites() {
    return [{ source: '/api/:path*', destination: `${BACKEND_URL}/api/:path*` }];
  },

  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      // Patient-level predictions must never be cached.
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};

export default nextConfig;
