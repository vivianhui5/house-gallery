const RESERVED = new Set(['admin', 'api', 'media', 'photos', '_next', 'favicon.ico', 'robots.txt'])

export function slugify(name: string, taken: string[]) {
  let base = name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
  if (!base) base = 'folder'
  if (RESERVED.has(base)) base = `${base}-photos`
  let slug = base
  for (let i = 2; taken.includes(slug); i++) slug = `${base}-${i}`
  return slug
}
