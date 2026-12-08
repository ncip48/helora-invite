import { prisma } from '../../utils/prisma'
import { toInstant, toLocal } from '#shared/utils/datetime'
import type { EventInput } from '#shared/schemas/invitation'

const select = {
  id: true, name: true, startsAt: true, endsAt: true, timezone: true, venueName: true, address: true,
  mapsUrl: true, latitude: true, longitude: true, description: true, sortOrder: true
} as const

type Row = {
  id: string; name: string; startsAt: Date; endsAt: Date | null; timezone: string; venueName: string; address: string
  mapsUrl: string | null; latitude: { toString(): string } | null; longitude: { toString(): string } | null
  description: string | null; sortOrder: number
}

/** Waktu dikirim ke client sebagai bagian lokal (tanggal/jam di zona acara) agar tidak ambigu. */
function toDto(e: Row) {
  const start = toLocal(e.startsAt, e.timezone)
  return {
    id: e.id, name: e.name, date: start.date, startTime: start.time,
    endTime: e.endsAt ? toLocal(e.endsAt, e.timezone).time : null,
    timezone: e.timezone, venueName: e.venueName, address: e.address, mapsUrl: e.mapsUrl,
    latitude: e.latitude === null ? null : Number(e.latitude), longitude: e.longitude === null ? null : Number(e.longitude),
    description: e.description, sortOrder: e.sortOrder
  }
}

const toData = (i: EventInput) => ({
  name: i.name, timezone: i.timezone, venueName: i.venueName, address: i.address,
  startsAt: toInstant(i.date, i.startTime, i.timezone),
  endsAt: i.endTime ? toInstant(i.date, i.endTime, i.timezone) : null,
  mapsUrl: i.mapsUrl ?? null, latitude: i.latitude ?? null, longitude: i.longitude ?? null, description: i.description ?? null
})

export async function listEvents(invitationId: string) {
  const rows = await prisma.weddingEvent.findMany({ where: { invitationId }, select, orderBy: [{ sortOrder: 'asc' }, { startsAt: 'asc' }] })
  return rows.map(toDto)
}

export async function createEvent(invitationId: string, input: EventInput) {
  const count = await prisma.weddingEvent.count({ where: { invitationId } })
  if (count >= 20) throw httpError(422, 'Maksimal 20 acara per undangan.')
  const last = await prisma.weddingEvent.aggregate({ where: { invitationId }, _max: { sortOrder: true } })
  const row = await prisma.weddingEvent.create({ data: { invitationId, ...toData(input), sortOrder: (last._max.sortOrder ?? -1) + 1 }, select })
  return toDto(row)
}

/** Selalu menyertakan invitationId di where → acara milik undangan lain tidak bisa disentuh (IDOR). */
export async function updateEvent(invitationId: string, eventId: string, input: EventInput) {
  const { count } = await prisma.weddingEvent.updateMany({ where: { id: eventId, invitationId }, data: toData(input) })
  if (!count) throw notFound('Acara')
  return toDto(await prisma.weddingEvent.findFirstOrThrow({ where: { id: eventId, invitationId }, select }))
}

export async function deleteEvent(invitationId: string, eventId: string) {
  const { count } = await prisma.weddingEvent.deleteMany({ where: { id: eventId, invitationId } })
  if (!count) throw notFound('Acara')
}

export async function reorderEvents(invitationId: string, ids: string[]) {
  const current = await prisma.weddingEvent.findMany({ where: { invitationId }, select: { id: true } })
  const same = ids.length === current.length && new Set(ids).size === ids.length && current.every((c) => ids.includes(c.id))
  if (!same) throw httpError(422, 'Daftar acara tidak cocok.')
  await prisma.$transaction(ids.map((id, i) => prisma.weddingEvent.update({ where: { id }, data: { sortOrder: i } })))
}
