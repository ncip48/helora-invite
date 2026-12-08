import type { H3Event } from 'h3'
import type { AuthUser, RoleSummary } from '#shared/types/auth'
import { prisma } from './prisma'
import { SESSION_COOKIE, hashToken } from './session'
import { effectivePermissions, isSuperAdmin } from '../modules/rbac/policy'

export interface AuthContext {
  user: { id: string; name: string; email: string; avatar: string | null }
  sessionId: string
  roles: RoleSummary[]
  activeRole: RoleSummary | null
  permissions: Set<string>
}

const roleSelect = { id: true, slug: true, name: true } as const

/** Resolusi permission efektif untuk role aktif. Selalu dibaca dari DB, tidak dari client. */
export async function resolvePermissions(userId: string, activeRole: RoleSummary | null): Promise<Set<string>> {
  if (!activeRole) return new Set()
  const [rolePerms, direct] = await Promise.all([
    isSuperAdmin(activeRole.slug)
      ? prisma.permission.findMany({ select: { slug: true } }).then((rows) => rows.map((r) => r.slug))
      : prisma.rolePermission
          .findMany({ where: { roleId: activeRole.id }, select: { permission: { select: { slug: true } } } })
          .then((rows) => rows.map((r) => r.permission.slug)),
    prisma.userPermission.findMany({ where: { userId }, select: { effect: true, permission: { select: { slug: true } } } })
  ])
  return effectivePermissions(rolePerms, direct.map((d) => ({ slug: d.permission.slug, effect: d.effect })))
}

export function toAuthUser(ctx: Pick<AuthContext, 'user' | 'roles' | 'activeRole' | 'permissions'>): AuthUser {
  return { ...ctx.user, roles: ctx.roles, activeRole: ctx.activeRole, permissions: [...ctx.permissions].sort() }
}

/** Bangun konteks auth untuk user + role aktif tertentu (dipakai login/switch-role). */
export async function buildAuthUser(userId: string, activeRoleId: string | null): Promise<AuthUser> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: userId },
    select: { id: true, name: true, email: true, avatar: true, roles: { select: { role: { select: roleSelect } } } }
  })
  const roles = user.roles.map((r) => r.role)
  const activeRole = roles.find((r) => r.id === activeRoleId) ?? null
  const permissions = await resolvePermissions(userId, activeRole)
  return toAuthUser({ user: { id: user.id, name: user.name, email: user.email, avatar: user.avatar }, roles, activeRole, permissions })
}

/** Baca sesi dari cookie. Role aktif divalidasi ulang terhadap UserRole pada setiap request. */
export async function getAuth(event: H3Event): Promise<AuthContext | null> {
  const cache = event.context as { auth?: AuthContext | null }
  if (cache.auth !== undefined) return cache.auth

  const token = getCookie(event, SESSION_COOKIE)
  let result: AuthContext | null = null
  if (token) {
    const session = await prisma.session.findUnique({
      where: { tokenHash: hashToken(token) },
      select: {
        id: true, expiresAt: true, activeRoleId: true, lastUsedAt: true,
        user: { select: { id: true, name: true, email: true, avatar: true, disabledAt: true, roles: { select: { role: { select: roleSelect } } } } }
      }
    })
    if (session && session.expiresAt > new Date() && !session.user.disabledAt) {
      const roles = session.user.roles.map((r) => r.role)
      const activeRole = roles.find((r) => r.id === session.activeRoleId) ?? null
      const { disabledAt: _d, roles: _r, ...user } = session.user
      result = { user, sessionId: session.id, roles, activeRole, permissions: await resolvePermissions(user.id, activeRole) }
      if (Date.now() - session.lastUsedAt.getTime() > 5 * 60 * 1000) {
        void prisma.session.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } }).catch(() => undefined)
      }
    }
  }
  cache.auth = result
  return result
}

export async function requireAuth(event: H3Event): Promise<AuthContext> {
  const ctx = await getAuth(event)
  if (!ctx) throw unauthorized()
  return ctx
}

/** Wajib login + memiliki salah satu permission (pada role aktif). */
export async function requirePermission(event: H3Event, ...slugs: string[]): Promise<AuthContext> {
  const ctx = await requireAuth(event)
  if (!slugs.some((s) => ctx.permissions.has(s))) throw forbidden()
  return ctx
}

export type InvitationAccess = 'OWNER' | 'EDITOR' | 'GUEST_MANAGER' | 'VIEWER'

/**
 * Otorisasi level-resource: user harus anggota undangan dengan salah satu level yang diizinkan,
 * atau memiliki `invitation.manage-all`. Tanpa akses → 404 agar keberadaan undangan tidak bocor.
 * Pemanggil tetap harus memanggil requirePermission untuk aksi spesifik.
 */
export async function requireInvitationAccess(event: H3Event, invitationId: string, allowed: InvitationAccess[]) {
  const ctx = await requireAuth(event)
  const invitation = await prisma.invitation.findFirst({ where: { id: invitationId, deletedAt: null }, select: { id: true, ownerId: true } })
  if (!invitation) throw notFound('Undangan')
  if (ctx.permissions.has('invitation.manage-all')) return { ctx, invitation, accessLevel: 'OWNER' as InvitationAccess }
  const member = await prisma.invitationMember.findUnique({
    where: { invitationId_userId: { invitationId, userId: ctx.user.id } },
    select: { accessLevel: true }
  })
  if (!member || !allowed.includes(member.accessLevel)) throw notFound('Undangan')
  return { ctx, invitation, accessLevel: member.accessLevel as InvitationAccess }
}

/** Akses level-undangan standar. Tanpa akses → 404. */
export const ACCESS = {
  view: ['OWNER', 'EDITOR', 'GUEST_MANAGER', 'VIEWER'],
  edit: ['OWNER', 'EDITOR'],
  guests: ['OWNER', 'GUEST_MANAGER'],
  owner: ['OWNER']
} as const satisfies Record<string, InvitationAccess[]>

/** Gabungan 3 lapis: login → permission (role aktif) → akses resource (/api/invitations/:id/**). */
export async function guardInvitation(event: H3Event, permission: string, levels: readonly InvitationAccess[]) {
  const invitationId = getRouterParam(event, 'id')
  if (!invitationId) throw httpError(400, 'ID undangan tidak valid.')
  await requirePermission(event, permission)
  const { ctx, accessLevel } = await requireInvitationAccess(event, invitationId, [...levels])
  return { ctx, invitationId, accessLevel }
}
