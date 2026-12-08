export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/
export const RESERVED_SLUGS: ReadonlySet<string> = new Set(['admin', 'api', 'new', 'dashboard', 'login', 'register', 'preview', 'select'])

/** "Andika & Sarah" → "andika-sarah". Diakritik dibuang, maksimal 60 karakter. */
export function slugify(input: string): string {
  return input
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' dan ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')
}
