import { prisma } from '../../utils/prisma'

/** Ringkasan lintas undangan milik user (anggota). Angka tamu/RSVP hanya dihitung bila role aktif punya izin. */
export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'invitation.view')
  const mine = { invitation: { members: { some: { userId: ctx.user.id } }, deletedAt: null } }
  const [guests, rsvps, headcount] = await Promise.all([
    ctx.permissions.has('guest.view') ? prisma.guest.count({ where: mine }) : null,
    ctx.permissions.has('rsvp.view') ? prisma.rsvp.groupBy({ by: ['status'], where: mine, _count: { _all: true } }) : null,
    ctx.permissions.has('rsvp.view') ? prisma.rsvp.aggregate({ where: { ...mine, status: 'ATTENDING' }, _sum: { guestCount: true } }) : null
  ])
  const n = (s: string) => rsvps?.find((r) => r.status === s)?._count._all ?? 0
  return {
    guests,
    rsvp: rsvps && { total: rsvps.reduce((a, r) => a + r._count._all, 0), attending: n('ATTENDING'), notAttending: n('NOT_ATTENDING'), maybe: n('MAYBE'), headcount: headcount?._sum.guestCount ?? 0 }
  }
})
