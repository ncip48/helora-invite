import type { z } from 'zod'
import { prisma } from '../../utils/prisma'
import { processImage } from '../../utils/image'
import { deleteMediaQuietly, mediaStorage, mediaUrl, newMediaKey } from '../../utils/storage'
import type { storySchema } from '#shared/schemas/content'

type Input = z.output<typeof storySchema>
const select = { id: true, title: true, description: true, occurredOn: true, imageKey: true, sortOrder: true } as const
const toDto = (s: { id: string; title: string; description: string; occurredOn: Date | null; imageKey: string | null; sortOrder: number }) => ({
  id: s.id, title: s.title, description: s.description, date: s.occurredOn ? s.occurredOn.toISOString().slice(0, 10) : null, imageUrl: mediaUrl(s.imageKey), sortOrder: s.sortOrder
})
const data = (i: Input) => ({ title: i.title, description: i.description, occurredOn: i.date ? new Date(`${i.date}T00:00:00Z`) : null })

export async function listStories(invitationId: string) {
  return (await prisma.loveStory.findMany({ where: { invitationId }, select, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] })).map(toDto)
}
export async function createStory(invitationId: string, input: Input) {
  if ((await prisma.loveStory.count({ where: { invitationId } })) >= 20) throw httpError(422, 'Maksimal 20 bagian cerita.')
  const last = await prisma.loveStory.aggregate({ where: { invitationId }, _max: { sortOrder: true } })
  return toDto(await prisma.loveStory.create({ data: { invitationId, ...data(input), sortOrder: (last._max.sortOrder ?? -1) + 1 }, select }))
}
export async function updateStory(invitationId: string, id: string, input: Input) {
  const { count } = await prisma.loveStory.updateMany({ where: { id, invitationId }, data: data(input) })
  if (!count) throw notFound('Cerita')
  return toDto(await prisma.loveStory.findFirstOrThrow({ where: { id, invitationId }, select }))
}
export async function deleteStory(invitationId: string, id: string) {
  const s = await prisma.loveStory.findFirst({ where: { id, invitationId }, select: { imageKey: true } })
  if (!s) throw notFound('Cerita')
  await prisma.loveStory.delete({ where: { id } })
  await deleteMediaQuietly([s.imageKey])
}
export async function reorderStories(invitationId: string, ids: string[]) {
  const current = await prisma.loveStory.findMany({ where: { invitationId }, select: { id: true } })
  if (ids.length !== current.length || new Set(ids).size !== ids.length || !current.every((c) => ids.includes(c.id))) throw httpError(422, 'Daftar cerita tidak cocok.')
  await prisma.$transaction(ids.map((id, i) => prisma.loveStory.update({ where: { id }, data: { sortOrder: i } })))
}

export async function setStoryImage(invitationId: string, id: string, buffer: Buffer) {
  const story = await prisma.loveStory.findFirst({ where: { id, invitationId }, select: { imageKey: true } })
  if (!story) throw notFound('Cerita')
  const img = await processImage(buffer, { max: 1400 })
  const key = newMediaKey(invitationId, 'story')
  await mediaStorage().put(key, img.buffer, img.mimeType)
  try { await prisma.loveStory.update({ where: { id }, data: { imageKey: key } }) }
  catch (e) { await deleteMediaQuietly([key]); throw e }
  await deleteMediaQuietly([story.imageKey])
  return { imageUrl: mediaUrl(key) }
}
export async function removeStoryImage(invitationId: string, id: string) {
  const story = await prisma.loveStory.findFirst({ where: { id, invitationId }, select: { imageKey: true } })
  if (!story) throw notFound('Cerita')
  await prisma.loveStory.update({ where: { id }, data: { imageKey: null } })
  await deleteMediaQuietly([story.imageKey])
}
