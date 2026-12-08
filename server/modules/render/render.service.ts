import type { Prisma } from '@prisma/client'
import { toSnapshot } from './snapshot'
export { toSnapshot, snapshotDiffers } from './snapshot'
import { prisma } from '../../utils/prisma'
import { getCouple } from '../couples/couple.service'
import { listEvents } from '../events/event.service'
import { listImages } from '../gallery/gallery.service'
import { listStories } from '../stories/story.service'
import { listGifts } from '../gifts/gift.service'
import { getMusic } from '../music/music.service'
import { resolveConfig, type RenderConfig } from '#shared/templates/registry'
import { hydrateConfig } from '../templates/assets'
import type { RenderPayload } from '#shared/types/render'
import type { GiftDto } from '#shared/types/invitation'

/**
 * Rakit seluruh data renderer untuk sebuah undangan. Tidak melakukan otorisasi — pemanggil
 * (preview pemilik sekarang; endpoint publik di Phase 7) wajib memeriksa akses/status lebih dulu.
 */
export async function buildRenderPayload(invitationId: string, guest: { name: string; token: string } | null = null): Promise<RenderPayload> {
  const inv = await prisma.invitation.findUniqueOrThrow({
    where: { id: invitationId },
    select: { title: true, slug: true, status: true, template: { select: { renderer: true, config: true } } }
  })
  const [couple, events, gallery, stories, gifts, music] = await Promise.all([
    getCouple(invitationId), listEvents(invitationId), listImages(invitationId), listStories(invitationId), listGifts(invitationId), getMusic(invitationId)
  ])
  const strip = ({ saved: _s, ...p }: (typeof couple)['groom']) => p
  const groom = strip(couple.groom), bride = strip(couple.bride)
  const first = (p: { nickname: string | null; fullName: string }) => p.nickname || p.fullName.split(' ')[0] || ''
  return {
    renderer: inv.template.renderer,
    config: await hydrateConfig(resolveConfig(inv.template.renderer, inv.template.config)),
    data: {
      title: inv.title, slug: inv.slug, status: inv.status,
      coupleNames: [first(groom), first(bride)].filter(Boolean).join(' & '),
      couple: { introduction: couple.introduction, quote: couple.quote, groom, bride },
      events, gallery, stories, gifts: gifts as GiftDto[], music: music.enabled && music.audioUrl ? music : null, guestName: guest?.name ?? null, guestToken: guest?.token ?? null
    }
  }
}

/**
 * Payload untuk pengunjung. Membaca snapshot (edit draft tidak langsung mengubah undangan tayang).
 * Undangan yang tayang sebelum fitur snapshot dibuatkan snapshot-nya saat pertama dibuka.
 * Token tamu yang tidak dikenal diabaikan: halaman tetap tampil tanpa nama (tidak membocorkan valid/tidaknya token).
 */
export async function getPublicPayload(slug: string, token?: string): Promise<RenderPayload> {
  const inv = await prisma.invitation.findFirst({ where: { slug, status: 'PUBLISHED', deletedAt: null }, select: { id: true, publishedSnapshot: true } })
  if (!inv) throw notFound('Undangan')
  let snap = inv.publishedSnapshot as RenderPayload | null
  if (!snap) {
    snap = toSnapshot(await buildRenderPayload(inv.id))
    await prisma.invitation.update({ where: { id: inv.id }, data: { publishedSnapshot: snap as unknown as Prisma.InputJsonValue } })
  }
  const guest = token ? await prisma.guest.findFirst({ where: { invitationId: inv.id, token }, select: { name: true, token: true } }) : null
  return {
    renderer: snap.renderer,
    // URL aset latar & definisi ornamen kustom ikut dibekukan di snapshot.
    config: { ...resolveConfig(snap.renderer, snap.config), assets: (snap.config as RenderConfig).assets, customOrnaments: (snap.config as RenderConfig).customOrnaments },
    data: { ...snap.data, slug, status: 'PUBLISHED', guestName: guest?.name ?? null, guestToken: guest?.token ?? null }
  }
}

/** Tandai tamu "Dibuka". Dipanggil dari browser (bukan saat SSR) agar bot pratinjau tautan tidak ikut menandai. */
export async function markGuestOpened(slug: string, token: string) {
  await prisma.guest.updateMany({
    where: { token, deliveryStatus: { not: 'OPENED' }, invitation: { slug, status: 'PUBLISHED', deletedAt: null } },
    data: { deliveryStatus: 'OPENED' }
  })
}
