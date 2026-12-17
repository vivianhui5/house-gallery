/**
 * The site lives at https://www.atqhunter.com/2507: the atqhunter.com project forwards /2507 here.
 * Must match basePath in next.config.ts.
 */
export const BASE_PATH = '/2507'

/** Prefix an app path for plain <a>, <img>, fetch() and window.location, which Next does not prefix. */
export function withBase(path: string): string {
  return `${BASE_PATH}${path}`
}
