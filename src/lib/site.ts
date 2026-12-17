/** The site lives under this path on atqhunter.com (must match basePath in next.config.ts). */
export const BASE_PATH = '/2507'

/** Public origin of atqhunter.com (the bare domain redirects to www). */
export const SITE_ORIGIN = 'https://www.atqhunter.com'

/** Public address of the site. */
export const SITE_URL = `${SITE_ORIGIN}${BASE_PATH}`

/** Prefix an app path for plain <a>, <img>, fetch() and window.location, which Next does not prefix. */
export function withBase(path: string): string {
  return `${BASE_PATH}${path}`
}
