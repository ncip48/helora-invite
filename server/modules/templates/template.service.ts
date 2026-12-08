import type { z } from 'zod'
import { randomBytes } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { processImage } from '../../utils/image'
import { deleteMediaQuietly, mediaStorage, mediaUrl, newTemplateAssetKey } from '../../utils/storage'
import { collectAssetKeys, collectOrnamentKeys, getRenderer, resolveConfig } from '#shared/templates/registry'
import { hydrateConfig } from './assets'
import { assertOrnamentsExist } from '../ornaments/ornament.service'
import type { createTemplateSchema, updateTemplateSchema, categorySchema } from '#shared/schemas/template'

const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'
const select = {
  id: true, key: true, renderer: true, name: true, slug: true, description: true, thumbnail: true, config: true, status: true, isActive: true,
  categoryId: true, category: { select: { id: true, name: true } }, createdAt: true, updatedAt: true, _count: { select: { invitations: true } }
} as const
type Row = Prisma.TemplateGetPayload<{ select: typeof select }>

const toDto = ({ thumbnail, config, _count, ...t }: Row) => ({
  ...t, thumbnailUrl: mediaUrl(thumbnail), config: resolveConfig(t.renderer, config), invitationCount: _count.invitations
})

export async function listTemplates() {
  return (await prisma.template.findMany({ select, orderBy: [{ status: 'asc' }, { name: 'asc' }] })).map(toDto)
}
export async function getTemplate(id: string) {
  const t = await prisma.template.findUnique({ where: { id }, select })
  if (!t) throw notFound('Template')
  const dto = toDto(t)
  return { ...dto, config: await hydrateConfig(dto.config) } // detail: lengkap dengan URL aset & ornamen kustom
}

export async function createTemplate(input: z.output<typeof createTemplateSchema>) {
  if (input.categoryId && !(await prisma.templateCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } }))) throw httpError(422, 'Kategori tidak ditemukan.')
  try {
    return await prisma.template.create({
      data: {
        key: input.key, slug: input.key, name: input.name, renderer: input.renderer, description: input.description,
        categoryId: input.categoryId, config: getRenderer(input.renderer).defaultConfig, status: 'DRAFT', isActive: true
      },
      select: { id: true }
    })
  } catch (e) {
    if (isUnique(e)) throw httpError(409, 'Key template sudah dipakai.')
    throw e
  }
}

export async function updateTemplate(id: string, input: z.output<typeof updateTemplateSchema>) {
  if (input.categoryId && !(await prisma.templateCategory.findUnique({ where: { id: input.categoryId }, select: { id: true } }))) throw httpError(422, 'Kategori tidak ditemukan.')
  await getTemplate(id)
  // Latar bergambar hanya boleh merujuk aset milik template ini (mencegah memakai file template/undangan lain).
  if (collectAssetKeys(input.config).some((k) => !k.startsWith(`templates/${id}/bg/`))) throw httpError(422, 'Aset latar tidak valid untuk template ini.')
  await assertOrnamentsExist(collectOrnamentKeys(input.config)) // ornamen kustom yang dirujuk harus ada
  await prisma.template.update({
    where: { id },
    data: { name: input.name, description: input.description ?? null, categoryId: input.categoryId ?? null, isActive: input.isActive, config: input.config }
  })
}

export async function setTemplateStatus(id: string, status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') {
  await getTemplate(id)
  await prisma.template.update({ where: { id }, data: { status } })
}

export async function deleteTemplate(id: string) {
  const t = await getTemplate(id)
  if (t.invitationCount > 0) throw httpError(409, `Template dipakai ${t.invitationCount} undangan. Arsipkan atau nonaktifkan saja.`)
  const row = await prisma.template.findUnique({ where: { id }, select: { thumbnail: true, renderer: true, config: true } })
  await prisma.template.delete({ where: { id } })
  // Template tidak dipakai undangan mana pun (dicek di atas), jadi aset latarnya aman dihapus.
  await deleteMediaQuietly([row?.thumbnail, ...(row ? collectAssetKeys(resolveConfig(row.renderer, row.config)) : [])])
}

export async function setThumbnail(id: string, buffer: Buffer) {
  const old = await prisma.template.findUnique({ where: { id }, select: { thumbnail: true } })
  if (!old) throw notFound('Template')
  const img = await processImage(buffer, { max: 720 })
  const key = `templates/${id}/thumb/${randomBytes(12).toString('hex')}.webp`
  await mediaStorage().put(key, img.buffer, img.mimeType)
  try { await prisma.template.update({ where: { id }, data: { thumbnail: key } }) } catch (e) { await deleteMediaQuietly([key]); throw e }
  await deleteMediaQuietly([old.thumbnail])
  return { thumbnailUrl: mediaUrl(key) }
}
export async function removeThumbnail(id: string) {
  const old = await prisma.template.findUnique({ where: { id }, select: { thumbnail: true } })
  if (!old) throw notFound('Template')
  await prisma.template.update({ where: { id }, data: { thumbnail: null } })
  await deleteMediaQuietly([old.thumbnail])
}

/** Template yang boleh dipilih user saat membuat/ubah undangan. */
export async function listAvailable() {
  const rows = await prisma.template.findMany({
    where: { status: 'PUBLISHED', isActive: true }, orderBy: { name: 'asc' },
    select: { id: true, key: true, renderer: true, name: true, description: true, thumbnail: true, config: true, category: { select: { name: true } } }
  })
  return rows.map(({ thumbnail, config, ...t }) => ({ ...t, thumbnailUrl: mediaUrl(thumbnail), config: resolveConfig(t.renderer, config) }))
}

// ------------------------------------------------------------------ Kategori
export const listCategories = () =>
  prisma.templateCategory.findMany({ orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }], select: { id: true, name: true, slug: true, sortOrder: true, _count: { select: { templates: true } } } })
    .then((rows) => rows.map(({ _count, ...c }) => ({ ...c, templateCount: _count.templates })))

export async function createCategory(input: z.output<typeof categorySchema>) {
  try { return await prisma.templateCategory.create({ data: input, select: { id: true } }) }
  catch (e) { if (isUnique(e)) throw httpError(409, 'Slug kategori sudah dipakai.'); throw e }
}
export async function updateCategory(id: string, input: z.output<typeof categorySchema>) {
  try { await prisma.templateCategory.update({ where: { id }, data: input }) }
  catch (e) {
    if (isUnique(e)) throw httpError(409, 'Slug kategori sudah dipakai.')
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw notFound('Kategori')
    throw e
  }
}
export async function deleteCategory(id: string) {
  try { await prisma.templateCategory.delete({ where: { id } }) } // template terkait: categoryId → null
  catch (e) { if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2025') throw notFound('Kategori'); throw e }
}

/**
 * Unggah gambar latar untuk blok. Aset TIDAK dihapus saat config diganti: snapshot undangan tayang masih bisa merujuknya.
 * (Aset yatim dari unggahan yang tak pernah disimpan akan terhapus bersama template.)
 */
export async function uploadTemplateAsset(id: string, buffer: Buffer) {
  if (!(await prisma.template.findUnique({ where: { id }, select: { id: true } }))) throw notFound('Template')
  const img = await processImage(buffer, { max: 1600 })
  const key = newTemplateAssetKey(id)
  await mediaStorage().put(key, img.buffer, img.mimeType)
  return { key, url: mediaUrl(key)! }
}
