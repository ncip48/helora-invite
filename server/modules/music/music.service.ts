import type { z } from 'zod'
import { prisma } from '../../utils/prisma'
import type { musicSchema } from '#shared/schemas/content'

const select = { enabled: true, title: true, artist: true, audioUrl: true, autoplay: true, loop: true } as const
const DEFAULT = { enabled: false, title: null, artist: null, audioUrl: null, autoplay: true, loop: true }

export async function getMusic(invitationId: string) {
  return (await prisma.music.findUnique({ where: { invitationId }, select })) ?? DEFAULT
}
export async function saveMusic(invitationId: string, i: z.output<typeof musicSchema>) {
  const d = { enabled: i.enabled, title: i.title ?? null, artist: i.artist ?? null, audioUrl: i.audioUrl ?? null, autoplay: i.autoplay, loop: i.loop }
  return prisma.music.upsert({ where: { invitationId }, update: d, create: { invitationId, ...d }, select })
}
