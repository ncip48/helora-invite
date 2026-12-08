import type { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import type { AuthContext } from '../../utils/auth'
import { ALL_PERMISSIONS } from '#shared/constants/permissions'
import type { createRoleSchema, updateRoleSchema, createPermissionSchema, updatePermissionSchema } from '#shared/schemas/rbac'
import { SUPER_ADMIN_SLUG, isSuperAdmin, missingPermissions } from './policy'

const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'

// ------------------------------------------------------------------ Roles

export async function listRoles() {
  const roles = await prisma.role.findMany({
    orderBy: [{ isSystem: 'desc' }, { name: 'asc' }],
    select: { id: true, name: true, slug: true, description: true, isSystem: true, _count: { select: { users: true, permissions: true } } }
  })
  return roles.map(({ _count, ...r }) => ({ ...r, userCount: _count.users, permissionCount: _count.permissions }))
}

export async function getRole(id: string) {
  const role = await prisma.role.findUnique({
    where: { id },
    select: { id: true, name: true, slug: true, description: true, isSystem: true, permissions: { select: { permission: { select: { slug: true } } } } }
  })
  if (!role) throw notFound('Role')
  const { permissions, ...rest } = role
  return { ...rest, permissions: permissions.map((p) => p.permission.slug) }
}

export async function createRole(input: z.output<typeof createRoleSchema>) {
  try {
    return await prisma.role.create({ data: { ...input, isSystem: false }, select: { id: true } })
  } catch (e) {
    if (isUnique(e)) throw httpError(409, 'Slug role sudah dipakai.')
    throw e
  }
}

export async function updateRole(id: string, input: z.output<typeof updateRoleSchema>) {
  await getRole(id)
  await prisma.role.update({ where: { id }, data: input })
}

export async function deleteRole(id: string) {
  const role = await getRole(id)
  if (role.isSystem) throw httpError(409, 'Role sistem tidak dapat dihapus.')
  await prisma.role.delete({ where: { id } })
}

/** Mengganti seluruh permission sebuah role. Actor hanya boleh MENAMBAH permission yang ia miliki. */
export async function setRolePermissions(actor: AuthContext, id: string, slugs: string[]) {
  const role = await getRole(id)
  if (role.slug === SUPER_ADMIN_SLUG) throw httpError(409, 'Permission Super Administrator tidak dapat diubah.')

  const target = [...new Set(slugs)]
  const found = await prisma.permission.findMany({ where: { slug: { in: target } }, select: { id: true, slug: true } })
  if (found.length !== target.length) throw httpError(422, 'Ada permission yang tidak dikenal.')

  if (!isSuperAdmin(actor.activeRole?.slug)) {
    const added = target.filter((s) => !role.permissions.includes(s))
    if (missingPermissions(actor.permissions, added).length) throw httpError(403, 'Anda tidak dapat memberikan permission yang tidak Anda miliki.')
  }
  await prisma.$transaction([
    prisma.rolePermission.deleteMany({ where: { roleId: id } }),
    prisma.rolePermission.createMany({ data: found.map((p) => ({ roleId: id, permissionId: p.id })) })
  ])
}

// ------------------------------------------------------------------ Permissions

export const listPermissions = () =>
  prisma.permission.findMany({
    orderBy: [{ module: 'asc' }, { action: 'asc' }],
    select: { id: true, slug: true, name: true, description: true, module: true, action: true, _count: { select: { roles: true } } }
  }).then((rows) => rows.map(({ _count, ...p }) => ({ ...p, roleCount: _count.roles })))

export async function createPermission(input: z.output<typeof createPermissionSchema>) {
  try {
    return await prisma.permission.create({
      data: { slug: `${input.module}.${input.action}`, module: input.module, action: input.action, name: input.name, description: input.description },
      select: { id: true }
    })
  } catch (e) {
    if (isUnique(e)) throw httpError(409, 'Permission sudah ada.')
    throw e
  }
}

export async function updatePermission(id: string, input: z.output<typeof updatePermissionSchema>) {
  if (!(await prisma.permission.findUnique({ where: { id }, select: { id: true } }))) throw notFound('Permission')
  await prisma.permission.update({ where: { id }, data: input })
}

export async function deletePermission(id: string) {
  const p = await prisma.permission.findUnique({ where: { id }, select: { slug: true } })
  if (!p) throw notFound('Permission')
  if (ALL_PERMISSIONS.some((d) => d.slug === p.slug)) throw httpError(409, 'Permission bawaan sistem tidak dapat dihapus.')
  await prisma.permission.delete({ where: { id } })
}
