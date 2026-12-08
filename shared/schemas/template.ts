import { z } from 'zod'
import { RENDERER_KEYS, templateConfigSchema } from '../templates/registry'

const blank = (v: unknown) => (v === '' || v === null ? undefined : v)
const key = z.string().trim().toLowerCase().regex(/^[a-z][a-z0-9-]{2,48}$/, 'Huruf kecil, angka, tanda hubung (3–49 karakter), diawali huruf.')
const nameField = z.string().trim().min(2, 'Nama minimal 2 karakter.').max(80)
const descField = z.preprocess(blank, z.string().trim().max(300).optional())

export const createTemplateSchema = z.object({
  key, name: nameField, renderer: z.enum(RENDERER_KEYS), description: descField,
  categoryId: z.preprocess(blank, z.string().max(64).optional())
})
export const updateTemplateSchema = z.object({
  name: nameField, description: z.preprocess(blank, z.string().trim().max(300).nullable().optional()),
  categoryId: z.preprocess(blank, z.string().max(64).nullable().optional()),
  isActive: z.boolean(), config: templateConfigSchema
})
export const templateStatusSchema = z.object({ status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']) })
export const categorySchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter.').max(60),
  slug: key, sortOrder: z.coerce.number().int().min(0).max(999).default(0)
})
