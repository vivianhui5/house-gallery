import type { NextConfig } from 'next'

// The site lives at www.atqhunter.com/2507 (keep in step with src/lib/site.ts).
// The atqhunter.com project forwards /2507 requests here.
const BASE_PATH = '/2507'
const SITE_URL = `https://www.atqhunter.com${BASE_PATH}`

const securityHeaders = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
]

const nextConfig: NextConfig = {
  basePath: BASE_PATH,
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  experimental: {
    // Visitors' browsers are on atqhunter.com while this app answers on its own Vercel host,
    // so forms (server actions) from atqhunter.com must be allowed explicitly.
    serverActions: { allowedOrigins: ['www.atqhunter.com', 'atqhunter.com'] },
  },
  async redirects() {
    const oldHost = [{ type: 'host' as const, value: '2507northfield.atqhunter.com' }]
    return [
      // The previous address, 2507northfield.atqhunter.com, forwards to the new one.
      { source: '/', has: oldHost, destination: SITE_URL, permanent: true, basePath: false },
      { source: '/2507/:path*', has: oldHost, destination: `${SITE_URL}/:path*`, permanent: true, basePath: false },
      { source: '/:path*', has: oldHost, destination: `${SITE_URL}/:path*`, permanent: true, basePath: false },
    ]
  },
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ]
  },
}

export default nextConfig
