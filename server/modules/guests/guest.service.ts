import type { z } from 'zod'
import { randomBytes } from 'node:crypto'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import { GUEST_LIMIT, type bulkGuestSchema, type guestSchema } from '#shared/schemas/guest'

const select = {
  id: true, name: true, groupName: true, category: true, token: true, deliveryStatus: true, createdAt: true,
  rsvp: { select: { status: true, guestCount: true } }
} as const

/** Token acak 72-bit untuk URL personal (?to=…). Tidak berurutan sehingga tidak bisa ditebak. */
const newToken = () => randomBytes(9).toString('base64url')
const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'

export const listGuests = (invitationId: string) =>
  prisma.guest.findMany({ where: { invitationId }, select, orderBy: [{ createdAt: 'desc' }, { name: 'asc' }], take: GUEST_LIMIT })

async function assertRoom(invitationId: string, adding: number) {
  const count = await prisma.guest.count({ where: { invitationId } })
  if (count + adding > GUEST_LIMIT) throw httpError(422, `Maksimal ${GUEST_LIMIT} tamu per undangan (sisa ${Math.max(0, GUEST_LIMIT - count)}).`)
}

export async function createGuest(invitationId: string, input: z.output<typeof guestSchema>) {
  await assertRoom(invitationId, 1)
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      return await prisma.guest.create({
        data: { invitationId, name: input.name, groupName: input.groupName ?? null, category: input.category ?? null, token: newToken(), deliveryStatus: input.deliveryStatus ?? 'NOT_SENT' },
        select
      })
    } catch (e) { if (!isUnique(e)) throw e }
  }
  throw httpError(500, 'Gagal membuat tamu. Coba lagi.')
}

/** Tambah banyak tamu; nama yang sudah ada (tanpa memandang huruf besar/kecil) dilewati. Format baris: "Nama, Grup". */
export async function createGuestsBulk(invitationId: string, input: z.output<typeof bulkGuestSchema>) {
  const parsed = input.names.map((raw) => {
    const [name = '', group] = raw.split(',').map((s) => s.trim())
    return { name: name.slice(0, 100), groupName: (group || input.groupName || null)?.slice(0, 50) ?? null }
  }).filter((g) => g.name.length >= 2)
  const existing = new Set((await prisma.guest.findMany({ where: { invitationId }, select: { name: true } })).map((g) => g.name.toLowerCase()))
  const seen = new Set(existing)
  const fresh = parsed.filter((g) => { const k = g.name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
  await assertRoom(invitationId, fresh.length)
  if (fresh.length) {
    await prisma.guest.createMany({ data: fresh.map((g) => ({ invitationId, name: g.name, groupName: g.groupName, category: input.category ?? null, token: newToken() })) })
  }
  return { created: fresh.length, skipped: parsed.length - fresh.length }
}

export async function updateGuest(invitationId: string, id: string, input: z.output<typeof guestSchema>) {
  const { count } = await prisma.guest.updateMany({
    where: { id, invitationId },
    data: { name: input.name, groupName: input.groupName ?? null, category: input.category ?? null, ...(input.deliveryStatus ? { deliveryStatus: input.deliveryStatus } : {}) }
  })
  if (!count) throw notFound('Tamu')
}

export async function deleteGuest(invitationId: string, id: string) {
  const { count } = await prisma.guest.deleteMany({ where: { id, invitationId } })
  if (!count) throw notFound('Tamu')
}

/** Ganti token bila tautan personal bocor/disalahgunakan. Tautan lama langsung tidak berlaku. */
export async function regenerateToken(invitationId: string, id: string) {
  const { count } = await prisma.guest.updateMany({ where: { id, invitationId }, data: { token: newToken(), deliveryStatus: 'NOT_SENT' } })
  if (!count) throw notFound('Tamu')
}
