import type { z } from 'zod'
import { prisma } from '../../utils/prisma'
import type { rsvpSubmitSchema } from '#shared/schemas/guest'

type Status = 'ATTENDING' | 'NOT_ATTENDING' | 'MAYBE'
const MAX_RSVP = 1000

/** Hanya undangan PUBLISHED yang menerima input publik; selain itu 404 (tidak membocorkan keberadaan). */
export async function findPublishedInvitation(slug: string) {
  const inv = await prisma.invitation.findFirst({ where: { slug, status: 'PUBLISHED', deletedAt: null }, select: { id: true } })
  if (!inv) throw notFound('Undangan')
  return inv
}

export async function resolveGuest(invitationId: string, token: string | undefined) {
  if (!token) return null
  return prisma.guest.findFirst({ where: { invitationId, token }, select: { id: true } })
}

export async function submitRsvp(slug: string, input: z.output<typeof rsvpSubmitSchema>) {
  const inv = await findPublishedInvitation(slug)
  const guest = await resolveGuest(inv.id, input.guestToken) // token tak dikenal → diperlakukan sebagai tamu umum
  const data = { name: input.name, status: input.status, guestCount: input.status === 'ATTENDING' ? input.guestCount : 0 }

  if (guest) {
    // Tamu bertoken: satu RSVP per tamu; mengirim ulang = mengubah jawaban.
    await prisma.rsvp.upsert({ where: { guestId: guest.id }, update: data, create: { invitationId: inv.id, guestId: guest.id, ...data } })
    return
  }
  const sameName = await prisma.rsvp.findFirst({ where: { invitationId: inv.id, guestId: null, name: { equals: input.name, mode: 'insensitive' } }, select: { id: true } })
  if (sameName) { await prisma.rsvp.update({ where: { id: sameName.id }, data }); return }
  if ((await prisma.rsvp.count({ where: { invitationId: inv.id } })) >= MAX_RSVP) throw httpError(429, 'Kuota konfirmasi untuk undangan ini sudah penuh.')
  await prisma.rsvp.create({ data: { invitationId: inv.id, ...data } })
}

// ------------------------------------------------------------------ Dashboard

export async function listRsvps(invitationId: string, status?: Status) {
  const [items, grouped, totalGuests, responded] = await Promise.all([
    prisma.rsvp.findMany({
      where: { invitationId, ...(status ? { status } : {}) },
      select: { id: true, name: true, status: true, guestCount: true, createdAt: true, guest: { select: { id: true, groupName: true } } },
      orderBy: { createdAt: 'desc' }, take: MAX_RSVP
    }),
    prisma.rsvp.groupBy({ by: ['status'], where: { invitationId }, _count: { _all: true }, _sum: { guestCount: true } }),
    prisma.guest.count({ where: { invitationId } }),
    prisma.guest.count({ where: { invitationId, rsvp: { isNot: null } } })
  ])
  const stat = (s: Status) => grouped.find((g) => g.status === s)
  const stats = {
    attending: stat('ATTENDING')?._count._all ?? 0,
    notAttending: stat('NOT_ATTENDING')?._count._all ?? 0,
    maybe: stat('MAYBE')?._count._all ?? 0,
    headcount: stat('ATTENDING')?._sum.guestCount ?? 0,
    totalGuests, respondedGuests: responded
  }
  return { items, stats }
}

export async function deleteRsvp(invitationId: string, id: string) {
  const { count } = await prisma.rsvp.deleteMany({ where: { id, invitationId } })
  if (!count) throw notFound('RSVP')
}
