import type { z } from 'zod'
import { prisma } from '../../utils/prisma'
import { findPublishedInvitation } from '../rsvp/rsvp.service'
import type { wishSubmitSchema } from '#shared/schemas/guest'

const PAGE = 20
const MAX_WISHES = 2000

export async function submitWish(slug: string, input: z.output<typeof wishSubmitSchema>) {
  const inv = await findPublishedInvitation(slug)
  // Kirim ganda (klik dua kali / replay) tidak membuat duplikat.
  const dup = await prisma.wish.findFirst({
    where: { invitationId: inv.id, name: input.name, message: input.message, createdAt: { gt: new Date(Date.now() - 24 * 3600_000) } }, select: { id: true }
  })
  if (dup) return
  if ((await prisma.wish.count({ where: { invitationId: inv.id } })) >= MAX_WISHES) throw httpError(429, 'Kolom ucapan untuk undangan ini sudah penuh.')
  await prisma.wish.create({ data: { invitationId: inv.id, name: input.name, message: input.message } })
}

/** Publik: hanya ucapan yang tidak disembunyikan; hanya field yang perlu ditampilkan. */
export async function listPublicWishes(slug: string, cursor?: string) {
  const inv = await findPublishedInvitation(slug)
  const rows = await prisma.wish.findMany({
    where: { invitationId: inv.id, isHidden: false },
    select: { id: true, name: true, message: true, createdAt: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: PAGE + 1,
    ...(cursor ? { cursor: { id: cursor }, skip: 0 } : {})
  })
  const items = rows.slice(0, PAGE)
  return { items, nextCursor: rows.length > PAGE ? rows[PAGE]!.id : null }
}

// ------------------------------------------------------------------ Dashboard
export const listWishes = (invitationId: string) =>
  prisma.wish.findMany({ where: { invitationId }, select: { id: true, name: true, message: true, isHidden: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: MAX_WISHES })

export async function setWishHidden(invitationId: string, id: string, hidden: boolean) {
  const { count } = await prisma.wish.updateMany({ where: { id, invitationId }, data: { isHidden: hidden } })
  if (!count) throw notFound('Ucapan')
}
export async function deleteWish(invitationId: string, id: string) {
  const { count } = await prisma.wish.deleteMany({ where: { id, invitationId } })
  if (!count) throw notFound('Ucapan')
}
