import type { MetadataRoute } from 'next'
import { withBase } from '@/lib/site'

// Served at /2507/robots.txt, which crawlers don't read (atqhunter.com's own robots.txt is the one they see),
// so admin pages also send an X-Robots-Tag: noindex header (next.config.ts).
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: '*', disallow: ['/admin', '/media', '/api'].map(withBase) } }
}
