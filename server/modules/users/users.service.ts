import type { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import type { AuthContext } from '../../utils/auth'
import { hashPassword } from '../../utils/password'
import type { createUserSchema, updateUserSchema } from '#shared/schemas/rbac'
import { SUPER_ADMIN_SLUG, isSuperAdmin, missingPermissions } from '../rbac/policy'

const PAGE_SIZE = 15
const userSelect = {
  id: true, name: true, email: true, disabledAt: true, createdAt: true,
  roles: { select: { role: { select: { id: true, slug: true, name: true } } } }
} as const
interface RoleBrief { id: string; slug: string; name: string }
const shape = <T extends { roles: { role: RoleBrief }[] }>({ roles, ...rest }: T) => ({ ...rest, roles: roles.map((r) => r.role) })

export async function listUsers(q: string | undefined, page: number) {
  const where: Prisma.UserWhereInput = q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { email: { contains: q, mode: 'insensitive' } }] } : {}
  const [total, items] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({ where, select: userSelect, orderBy: { createdAt: 'desc' }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE })
  ])
  return { items: items.map(shape), total, page, pageSize: PAGE_SIZE }
}

async function getUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id }, select: userSelect })
  if (!user) throw notFound('User')
  return shape(user)
}
export const getUserDetail = getUser

/** Cegah privilege escalation: actor tidak boleh memberi role yang melebihi haknya. */
async function assertCanGrant(actor: AuthContext, roleIds: string[]) {
  const roles = await prisma.role.findMany({
    where: { id: { in: roleIds } },
    select: { id: true, slug: true, permissions: { select: { permission: { select: { slug: true } } } } }
  })
  if (roles.length !== new Set(roleIds).size) throw httpError(422, 'Ada role yang tidak dikenal.')
  if (isSuperAdmin(actor.activeRole?.slug)) return
  for (const r of roles) {
    const needed = r.permissions.map((p) => p.permission.slug)
    if (r.slug === SUPER_ADMIN_SLUG || missingPermissions(actor.permissions, needed).length) {
      throw httpError(403, 'Anda tidak dapat memberikan role yang melebihi hak akses Anda.')
    }
  }
}

/** Hanya Super Administrator yang boleh menyentuh akun Super Administrator lain. */
function assertCanManage(actor: AuthContext, target: { id: string; roles: { slug: string }[] }) {
  if (target.id !== actor.user.id && target.roles.some((r) => r.slug === SUPER_ADMIN_SLUG) && !isSuperAdmin(actor.activeRole?.slug)) {
    throw httpError(403, 'Hanya Super Administrator yang dapat mengelola akun ini.')
  }
}

async function assertNotLastSuperAdmin(userId: string) {
  const others = await prisma.user.count({
    where: { id: { not: userId }, disabledAt: null, roles: { some: { role: { slug: SUPER_ADMIN_SLUG } } } }
  })
  if (others === 0) throw httpError(409, 'Tidak bisa: ini satu-satunya Super Administrator aktif.')
}
const isSuper = (u: { roles: { slug: string }[] }) => u.roles.some((r) => r.slug === SUPER_ADMIN_SLUG)

export async function createUser(actor: AuthContext, input: z.output<typeof createUserSchema>) {
  await assertCanGrant(actor, input.roleIds)
  if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) throw httpError(409, 'Email sudah terdaftar.')
  return prisma.user.create({
    data: {
      name: input.name, email: input.email, passwordHash: await hashPassword(input.password),
      roles: { create: input.roleIds.map((roleId) => ({ roleId, assignedBy: actor.user.id })) }
    },
    select: { id: true }
  })
}

export async function updateUser(actor: AuthContext, id: string, input: z.output<typeof updateUserSchema>) {
  const target = await getUser(id)
  assertCanManage(actor, target)
  if (input.disabled && id === actor.user.id) throw httpError(409, 'Anda tidak dapat menonaktifkan akun sendiri.')
  if (input.disabled && isSuper(target)) await assertNotLastSuperAdmin(id)
  if (input.email && input.email !== target.email) {
    if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) throw httpError(409, 'Email sudah terdaftar.')
  }
  await prisma.user.update({
    where: { id },
    data: {
      name: input.name, email: input.email,
      ...(input.disabled === undefined ? {} : { disabledAt: input.disabled ? new Date() : null })
    }
  })
  if (input.disabled) await prisma.session.deleteMany({ where: { userId: id } })
}

export async function setUserRoles(actor: AuthContext, id: string, roleIds: string[]) {
  const target = await getUser(id)
  assertCanManage(actor, target)
  const ids = [...new Set(roleIds)]
  await assertCanGrant(actor, ids)

  const keepsSuper = ids.length > 0 && (await prisma.role.count({ where: { id: { in: ids }, slug: SUPER_ADMIN_SLUG } })) > 0
  if (isSuper(target) && !keepsSuper) await assertNotLastSuperAdmin(id)

  await prisma.$transaction([
    prisma.userRole.deleteMany({ where: { userId: id, roleId: { notIn: ids } } }),
    prisma.userRole.createMany({ data: ids.map((roleId) => ({ userId: id, roleId, assignedBy: actor.user.id })), skipDuplicates: true }),
    // Sesi yang role aktifnya baru dicabut harus memilih ulang.
    prisma.session.updateMany({ where: { userId: id, activeRoleId: { notIn: ids } }, data: { activeRoleId: null } })
  ])
}

export async function deleteUser(actor: AuthContext, id: string) {
  const target = await getUser(id)
  if (id === actor.user.id) throw httpError(409, 'Anda tidak dapat menghapus akun sendiri.')
  assertCanManage(actor, target)
  if (isSuper(target)) await assertNotLastSuperAdmin(id)
  try {
    await prisma.user.delete({ where: { id } })
  } catch (e) {
    // Invitation.ownerId memakai onDelete: Restrict — user pemilik undangan tidak boleh hilang diam-diam.
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2003') throw httpError(409, 'User masih memiliki undangan. Nonaktifkan akun saja.')
    throw e
  }
}
