import { z } from 'zod'
import { passwordRule } from './auth'

const id = z.string().min(1).max(64)
const token = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9-]*$/, 'Hanya huruf kecil, angka, dan tanda hubung.').max(50)

export const createRoleSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
  slug: token,
  description: z.string().trim().max(300).optional()
})
export const updateRoleSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80),
  description: z.string().trim().max(300).nullable().optional()
})
export const setRolePermissionsSchema = z.object({ permissions: z.array(z.string().max(100)).max(500) })

export const createPermissionSchema = z.object({
  module: token,
  action: token,
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).optional()
})
export const updatePermissionSchema = z.object({
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(300).nullable().optional()
})

const emailField = z.string().trim().toLowerCase().email('Format email tidak valid.').max(254)
export const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(100),
  email: emailField,
  password: passwordRule,
  roleIds: z.array(id).max(20).default([])
})
export const updateUserSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(100).optional(),
  email: emailField.optional(),
  disabled: z.boolean().optional()
})
export const setUserRolesSchema = z.object({ roleIds: z.array(id).max(20) })
export const listUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1)
})
