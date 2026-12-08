export interface RoleSummary {
  id: string
  slug: string
  name: string
}

/** Bentuk user yang aman dikirim ke client. Tidak pernah memuat passwordHash. */
export interface AuthUser {
  id: string
  name: string
  email: string
  avatar: string | null
  roles: RoleSummary[]
  activeRole: RoleSummary | null
  /** Permission efektif untuk role aktif — hasil resolusi server, hanya untuk UI. */
  permissions: string[]
}
