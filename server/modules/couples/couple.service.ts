import type { z } from 'zod'
import { prisma } from '../../utils/prisma'
import { processImage } from '../../utils/image'
import type { coupleSchema } from '#shared/schemas/invitation'

type Person = z.output<typeof coupleSchema>['groom']
const blankPerson = { fullName: '', nickname: null, fatherName: null, motherName: null, childOrder: null, instagram: null }

export async function getCouple(invitationId: string) {
  const couple = await prisma.couple.findUnique({
    where: { invitationId },
    select: { introduction: true, quote: true, partners: { select: { side: true, fullName: true, nickname: true, fatherName: true, motherName: true, childOrder: true, instagram: true, photoKey: true } } }
  })
  const pick = (side: 'GROOM' | 'BRIDE') => {
    const { side: _s, photoKey, ...rest } = couple?.partners.find((p) => p.side === side) ?? { side, photoKey: null, ...blankPerson }
    return { ...rest, photoUrl: mediaUrl(photoKey), saved: !!photoKey || rest.fullName !== '' }
  }
  return { introduction: couple?.introduction ?? null, quote: couple?.quote ?? null, groom: pick('GROOM'), bride: pick('BRIDE') }
}

const personData = (p: Person) => ({
  fullName: p.fullName, nickname: p.nickname ?? null, fatherName: p.fatherName ?? null, motherName: p.motherName ?? null,
  childOrder: p.childOrder ?? null, instagram: p.instagram?.replace(/^@/, '') ?? null
})

/** Upsert Couple + dua Partner dalam satu transaksi. */
export async function saveCouple(invitationId: string, input: z.output<typeof coupleSchema>) {
  await prisma.$transaction(async (tx) => {
    const couple = await tx.couple.upsert({
      where: { invitationId },
      update: { introduction: input.introduction ?? null, quote: input.quote ?? null },
      create: { invitationId, introduction: input.introduction ?? null, quote: input.quote ?? null },
      select: { id: true }
    })
    for (const [side, person] of [['GROOM', input.groom], ['BRIDE', input.bride]] as const) {
      const data = personData(person)
      await tx.partner.upsert({ where: { coupleId_side: { coupleId: couple.id, side } }, update: data, create: { coupleId: couple.id, side, ...data } })
    }
    await tx.invitation.update({ where: { id: invitationId }, data: { updatedAt: new Date() } })
  })
}

type Side = 'GROOM' | 'BRIDE'
async function findPartner(invitationId: string, side: Side) {
  const p = await prisma.partner.findFirst({ where: { side, couple: { invitationId } }, select: { id: true, photoKey: true } })
  if (!p) throw httpError(409, 'Simpan informasi mempelai terlebih dahulu sebelum mengunggah foto.')
  return p
}

/** Foto profil dipotong persegi 800px. File lama dihapus setelah yang baru tersimpan. */
export async function setPartnerPhoto(invitationId: string, side: Side, buffer: Buffer) {
  const partner = await findPartner(invitationId, side)
  const img = await processImage(buffer, { max: 800, square: true })
  const key = newMediaKey(invitationId, 'partner')
  await mediaStorage().put(key, img.buffer, img.mimeType)
  try { await prisma.partner.update({ where: { id: partner.id }, data: { photoKey: key } }) }
  catch (e) { await deleteMediaQuietly([key]); throw e }
  await deleteMediaQuietly([partner.photoKey])
  return { photoUrl: mediaUrl(key) }
}
export async function removePartnerPhoto(invitationId: string, side: Side) {
  const partner = await findPartner(invitationId, side)
  await prisma.partner.update({ where: { id: partner.id }, data: { photoKey: null } })
  await deleteMediaQuietly([partner.photoKey])
}
