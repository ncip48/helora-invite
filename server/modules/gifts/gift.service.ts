import type { z } from 'zod'
import { prisma } from '../../utils/prisma'
import type { giftSchema } from '#shared/schemas/content'

type Input = z.output<typeof giftSchema>
const select = { id: true, type: true, provider: true, accountNumber: true, accountHolder: true, description: true, address: true, sortOrder: true } as const

/** Field yang tidak relevan untuk tipe-nya dikosongkan agar data tetap bersih. */
const data = (i: Input) => i.type === 'ADDRESS'
  ? { type: i.type, provider: null, accountNumber: null, accountHolder: null, address: i.address ?? null, description: i.description ?? null }
  : { type: i.type, provider: i.provider ?? null, accountNumber: i.accountNumber ?? null, accountHolder: i.accountHolder ?? null, address: null, description: i.description ?? null }

export const listGifts = (invitationId: string) => prisma.weddingGift.findMany({ where: { invitationId }, select, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })

export async function createGift(invitationId: string, input: Input) {
  if ((await prisma.weddingGift.count({ where: { invitationId } })) >= 10) throw httpError(422, 'Maksimal 10 data hadiah.')
  const last = await prisma.weddingGift.aggregate({ where: { invitationId }, _max: { sortOrder: true } })
  return prisma.weddingGift.create({ data: { invitationId, ...data(input), sortOrder: (last._max.sortOrder ?? -1) + 1 }, select })
}
export async function updateGift(invitationId: string, id: string, input: Input) {
  const { count } = await prisma.weddingGift.updateMany({ where: { id, invitationId }, data: data(input) })
  if (!count) throw notFound('Data hadiah')
  return prisma.weddingGift.findFirstOrThrow({ where: { id, invitationId }, select })
}
export async function deleteGift(invitationId: string, id: string) {
  const { count } = await prisma.weddingGift.deleteMany({ where: { id, invitationId } })
  if (!count) throw notFound('Data hadiah')
}
