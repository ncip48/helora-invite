/**
 * Katalog permission — satu sumber kebenaran untuk seed, navigasi, dan pengecekan di server.
 * Slug berbentuk `<module>.<action>`. Permission tersimpan di database (dinamis),
 * tetapi slug yang dipakai kode didefinisikan di sini agar bertipe aman.
 */
export const PERMISSION_CATALOG = {
  user: ['view', 'create', 'update', 'delete'],
  role: ['view', 'create', 'update', 'delete', 'assign'],
  permission: ['view', 'create', 'update', 'delete'],
  invitation: ['view', 'create', 'update', 'delete', 'publish', 'unpublish', 'manage-all'],
  couple: ['view', 'update'],
  event: ['view', 'create', 'update', 'delete'],
  gallery: ['view', 'upload', 'update', 'delete'],
  story: ['view', 'create', 'update', 'delete'],
  gift: ['view', 'update'],
  music: ['view', 'update'],
  template: ['view', 'create', 'update', 'delete', 'publish', 'archive'],
  'template-category': ['view', 'create', 'update', 'delete'],
  ornament: ['view', 'create', 'update', 'delete'],
  guest: ['view', 'create', 'update', 'delete'],
  rsvp: ['view', 'delete'],
  wish: ['view', 'delete'],
  settings: ['view', 'update']
} as const

type Catalog = typeof PERMISSION_CATALOG
export type PermissionModule = keyof Catalog
export type PermissionSlug = { [M in PermissionModule]: `${M}.${Catalog[M][number]}` }[PermissionModule]

export interface PermissionDefinition {
  slug: PermissionSlug
  module: PermissionModule
  action: string
  name: string
}

export const ALL_PERMISSIONS: PermissionDefinition[] = (Object.keys(PERMISSION_CATALOG) as PermissionModule[]).flatMap(
  (module) =>
    (PERMISSION_CATALOG[module] as readonly string[]).map((action) => ({
      slug: `${module}.${action}` as PermissionSlug,
      module,
      action,
      name: `${module} ${action}`.replace(/-/g, ' ')
    }))
)
