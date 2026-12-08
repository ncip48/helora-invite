import { prisma } from '../../utils/prisma'
import { processImage } from '../../utils/image'
import { deleteMediaQuietly, mediaStorage, mediaUrl, newMediaKey } from '../../utils/storage'
import { GALLERY_LIMIT } from '#shared/schemas/content'

const select = { id: true, storageKey: true, width: true, height: true, altText: true, sortOrder: true, isCover: true, sizeBytes: true } as const
const toDto = (i: { id: string; storageKey: string; width: number | null; height: number | null; altText: string | null; sortOrder: number; isCover: boolean; sizeBytes: number }) =>
  ({ id: i.id, url: mediaUrl(i.storageKey)!, width: i.width, height: i.height, altText: i.altText, sortOrder: i.sortOrder, isCover: i.isCover, sizeBytes: i.sizeBytes })

export async function listImages(invitationId: string) {
  const rows = await prisma.galleryImage.findMany({ where: { invitationId }, select, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })
  return rows.map(toDto)
}

export async function uploadImage(invitationId: string, buffer: Buffer, altText?: string) {
  if ((await prisma.galleryImage.count({ where: { invitationId } })) >= GALLERY_LIMIT) throw httpError(422, `Maksimal ${GALLERY_LIMIT} foto per undangan.`)
  const img = await processImage(buffer, { max: 1800 })
  const key = newMediaKey(invitationId, 'gallery')
  await mediaStorage().put(key, img.buffer, img.mimeType)
  try {
    const last = await prisma.galleryImage.aggregate({ where: { invitationId }, _max: { sortOrder: true }, _count: true })
    const row = await prisma.galleryImage.create({
      data: {
        invitationId, storageKey: key, url: mediaUrl(key)!, mimeType: img.mimeType, sizeBytes: img.sizeBytes, width: img.width, height: img.height,
        altText: altText?.trim().slice(0, 200) || null, sortOrder: (last._max.sortOrder ?? -1) + 1,
        isCover: last._count === 0 // foto pertama otomatis jadi sampul
      },
      select
    })
    return toDto(row)
  } catch (e) {
    await deleteMediaQuietly([key]) // jangan tinggalkan objek yatim bila insert gagal
    throw e
  }
}

export async function updateAlt(invitationId: string, imageId: string, altText: string | undefined) {
  const { count } = await prisma.galleryImage.updateMany({ where: { id: imageId, invitationId }, data: { altText: altText ?? null } })
  if (!count) throw notFound('Foto')
}

export async function setCover(invitationId: string, imageId: string) {
  await prisma.$transaction(async (tx) => {
    if (!(await tx.galleryImage.findFirst({ where: { id: imageId, invitationId }, select: { id: true } }))) throw notFound('Foto')
    await tx.galleryImage.updateMany({ where: { invitationId, isCover: true }, data: { isCover: false } })
    await tx.galleryImage.update({ where: { id: imageId }, data: { isCover: true } })
  })
}

export async function deleteImage(invitationId: string, imageId: string) {
  const img = await prisma.galleryImage.findFirst({ where: { id: imageId, invitationId }, select: { storageKey: true, isCover: true } })
  if (!img) throw notFound('Foto')
  await prisma.galleryImage.delete({ where: { id: imageId } })
  if (img.isCover) {
    const next = await prisma.galleryImage.findFirst({ where: { invitationId }, orderBy: { sortOrder: 'asc' }, select: { id: true } })
    if (next) await prisma.galleryImage.update({ where: { id: next.id }, data: { isCover: true } })
  }
  await deleteMediaQuietly([img.storageKey])
}

export async function reorderImages(invitationId: string, ids: string[]) {
  const current = await prisma.galleryImage.findMany({ where: { invitationId }, select: { id: true } })
  if (ids.length !== current.length || new Set(ids).size !== ids.length || !current.every((c) => ids.includes(c.id))) throw httpError(422, 'Daftar foto tidak cocok.')
  await prisma.$transaction(ids.map((id, i) => prisma.galleryImage.update({ where: { id }, data: { sortOrder: i } })))
}
