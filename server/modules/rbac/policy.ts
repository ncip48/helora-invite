/** Aturan murni (tanpa I/O) untuk pencegahan privilege escalation — mudah diuji. */
export const SUPER_ADMIN_SLUG = 'super-administrator'

/** Actor hanya boleh memberikan permission yang dimilikinya sendiri. */
export function missingPermissions(actorPermissions: ReadonlySet<string>, needed: readonly string[]): string[] {
  return needed.filter((p) => !actorPermissions.has(p))
}

export function isSuperAdmin(activeRoleSlug: string | null | undefined) {
  return activeRoleSlug === SUPER_ADMIN_SLUG
}

/** Permission efektif: role aktif ∪ ALLOW langsung, lalu DENY langsung mengalahkan semuanya. */
export function effectivePermissions(
  rolePermissions: readonly string[],
  direct: ReadonlyArray<{ slug: string; effect: 'ALLOW' | 'DENY' }>
): Set<string> {
  const set = new Set(rolePermissions)
  for (const d of direct) if (d.effect === 'ALLOW') set.add(d.slug)
  for (const d of direct) if (d.effect === 'DENY') set.delete(d.slug)
  return set
}
