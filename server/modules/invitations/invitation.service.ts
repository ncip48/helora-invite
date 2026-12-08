import type { z } from 'zod'
import { Prisma } from '@prisma/client'
import { prisma } from '../../utils/prisma'
import type { AuthContext } from '../../utils/auth'
import { slugify } from '#shared/utils/slug'
import { toLocal } from '#shared/utils/datetime'
import { buildRenderPayload, snapshotDiffers, toSnapshot } from '../render/render.service'
import type { createInvitationSchema, updateInvitationSchema, memberSchema } from '#shared/schemas/invitation'

const isUnique = (e: unknown) => e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2002'

const summarySelect = (userId: string) => ({
  id: true, title: true, slug: true, status: true, publishedAt: true, updatedAt: true, templateId: true,
  template: { select: { id: true, name: true } },
  couple: { select: { partners: { select: { side: true, fullName: true, nickname: true } } } },
  events: { select: { startsAt: true, timezone: true }, orderBy: { startsAt: 'asc' as const }, take: 1 },
  members: { where: { userId }, select: { accessLevel: true }, take: 1 },
  images: { where: { isCover: true }, select: { storageKey: true }, take: 1 },
  _count: { select: { events: true } }
}) satisfies Prisma.InvitationSelect

type Row = Prisma.InvitationGetPayload<{ select: ReturnType<typeof summarySelect> }>

function toSummary(r: Row) {
  const partners = r.couple?.partners ?? []
  const groom = partners.find((p) => p.side === 'GROOM')
  const bride = partners.find((p) => p.side === 'BRIDE')
  const first = r.events[0]
  return {
    id: r.id, title: r.title, slug: r.slug, status: r.status, publishedAt: r.publishedAt, updatedAt: r.updatedAt,
    template: r.template, templateId: r.templateId,
    coupleNames: groom && bride ? `${groom.nickname || groom.fullName} & ${bride.nickname || bride.fullName}` : null,
    eventDate: first ? toLocal(first.startsAt, first.timezone).date : null,
    accessLevel: r.members[0]?.accessLevel ?? null,
    coverUrl: mediaUrl(r.images[0]?.storageKey),
    completion: { couple: !!(groom && bride), events: r._count.events > 0 }
  }
}

export async function listInvitations(ctx: AuthContext, scope: 'mine' | 'all') {
  const all = scope === 'all' && ctx.permissions.has('invitation.manage-all')
  const rows = await prisma.invitation.findMany({
    where: { deletedAt: null, ...(all ? {} : { members: { some: { userId: ctx.user.id } } }) },
    select: summarySelect(ctx.user.id),
    orderBy: { updatedAt: 'desc' },
    take: 200
  })
  return rows.map(toSummary)
}

export async function getInvitation(ctx: AuthContext, id: string, accessLevel: string) {
  const row = await prisma.invitation.findFirstOrThrow({ where: { id, deletedAt: null }, select: summarySelect(ctx.user.id) })
  const base = { ...toSummary(row), accessLevel }
  if (row.status !== 'PUBLISHED') return { ...base, pendingChanges: false }
  // Ada perubahan yang belum tayang? Bandingkan isi saat ini dengan snapshot yang sedang dilihat tamu.
  const [snap, fresh] = await Promise.all([prisma.invitation.findUnique({ where: { id }, select: { publishedSnapshot: true } }), buildRenderPayload(id)])
  return { ...base, pendingChanges: snap?.publishedSnapshot ? snapshotDiffers(snap.publishedSnapshot, fresh) : false }
}

async function assertTemplateUsable(templateId: string) {
  const t = await prisma.template.findFirst({ where: { id: templateId, status: 'PUBLISHED', isActive: true }, select: { id: true } })
  if (!t) throw httpError(422, 'Template tidak tersedia.')
}

async function uniqueSlug(base: string): Promise<string> {
  const root = slugify(base) || 'undangan'
  for (let i = 1; i <= 50; i++) {
    const candidate = i === 1 ? root : `${root.slice(0, 55)}-${i}`
    if (!(await prisma.invitation.findUnique({ where: { slug: candidate }, select: { id: true } }))) return candidate
  }
  return `${root.slice(0, 50)}-${Math.random().toString(36).slice(2, 8)}`
}

export async function isSlugAvailable(slug: string, exceptId?: string) {
  const found = await prisma.invitation.findUnique({ where: { slug }, select: { id: true } })
  return !found || found.id === exceptId
}

export async function createInvitation(ctx: AuthContext, input: z.output<typeof createInvitationSchema>) {
  await assertTemplateUsable(input.templateId)
  const slug = input.slug ?? (await uniqueSlug(input.title))
  try {
    // Invitation + keanggotaan OWNER dibuat atomik (nested create = satu transaksi).
    return await prisma.invitation.create({
      data: {
        title: input.title, slug, templateId: input.templateId, ownerId: ctx.user.id,
        members: { create: { userId: ctx.user.id, accessLevel: 'OWNER' } }
      },
      select: { id: true, slug: true }
    })
  } catch (e) {
    if (isUnique(e)) throw httpError(409, 'Slug sudah dipakai. Pilih slug lain.')
    throw e
  }
}

export async function updateInvitation(id: string, input: z.output<typeof updateInvitationSchema>) {
  await assertTemplateUsable(input.templateId)
  try {
    await prisma.invitation.update({ where: { id }, data: input })
  } catch (e) {
    if (isUnique(e)) throw httpError(409, 'Slug sudah dipakai. Pilih slug lain.')
    throw e
  }
}

/** Hapus permanen (cascade ke seluruh konten) lalu bersihkan objek storage. Slug langsung bebas dipakai kembali. */
export async function deleteInvitation(id: string) {
  const inv = await prisma.invitation.findUniqueOrThrow({
    where: { id },
    select: { images: { select: { storageKey: true } }, stories: { select: { imageKey: true } }, couple: { select: { partners: { select: { photoKey: true } } } } }
  })
  const keys = [
    ...inv.images.map((i) => i.storageKey),
    ...inv.stories.map((s) => s.imageKey),
    ...(inv.couple?.partners.map((p) => p.photoKey) ?? [])
  ]
  await prisma.invitation.delete({ where: { id } })
  await deleteMediaQuietly(keys)
}

/** Salin objek storage ke key baru: setiap undangan memiliki file-nya sendiri (menghapus salinan tidak merusak sumber). */
async function copyMedia(srcKey: string, destKey: string, copied: string[]) {
  const storage = mediaStorage()
  await storage.put(destKey, await storage.get(srcKey), 'image/webp')
  copied.push(destKey)
  return destKey
}

export async function duplicateInvitation(ctx: AuthContext, id: string) {
  const src = await prisma.invitation.findFirstOrThrow({
    where: { id, deletedAt: null },
    include: { couple: { include: { partners: true } }, events: true, images: true, stories: true, gifts: true, music: true }
  })
  const slug = await uniqueSlug(`${src.slug}-salinan`)
  let created: { id: string; slug: string }
  try {
    created = await prisma.invitation.create({
      data: {
        title: `${src.title} (salinan)`.slice(0, 120), slug, templateId: src.templateId, ownerId: ctx.user.id,
        themeConfig: src.themeConfig as Prisma.InputJsonValue,
        members: { create: { userId: ctx.user.id, accessLevel: 'OWNER' } },
        couple: src.couple
          ? {
              create: {
                introduction: src.couple.introduction, quote: src.couple.quote,
                // photoKey diisi setelah file disalin
                partners: { create: src.couple.partners.map(({ side, fullName, nickname, fatherName, motherName, childOrder, instagram }) => ({ side, fullName, nickname, fatherName, motherName, childOrder, instagram })) }
              }
            }
          : undefined,
        events: { create: src.events.map(({ name, startsAt, endsAt, timezone, venueName, address, mapsUrl, latitude, longitude, description, sortOrder }) => ({ name, startsAt, endsAt, timezone, venueName, address, mapsUrl, latitude, longitude, description, sortOrder })) },
        gifts: { create: src.gifts.map(({ type, provider, accountNumber, accountHolder, description, address, sortOrder }) => ({ type, provider, accountNumber, accountHolder, description, address, sortOrder })) },
        music: src.music ? { create: { enabled: src.music.enabled, title: src.music.title, artist: src.music.artist, audioUrl: src.music.audioUrl, autoplay: src.music.autoplay, loop: src.music.loop } } : undefined
      },
      select: { id: true, slug: true }
    })
  } catch (e) {
    if (isUnique(e)) throw httpError(409, 'Gagal membuat salinan, coba lagi.')
    throw e
  }

  // Salin media. Jika gagal di tengah jalan, batalkan seluruh salinan agar tidak ada undangan setengah jadi.
  const copied: string[] = []
  try {
    for (const p of src.couple?.partners ?? []) {
      if (!p.photoKey) continue
      const key = await copyMedia(p.photoKey, newMediaKey(created.id, 'partner'), copied)
      await prisma.partner.updateMany({ where: { couple: { invitationId: created.id }, side: p.side }, data: { photoKey: key } })
    }
    for (const img of src.images) {
      const key = await copyMedia(img.storageKey, newMediaKey(created.id, 'gallery'), copied)
      await prisma.galleryImage.create({ data: { invitationId: created.id, storageKey: key, url: mediaUrl(key)!, mimeType: img.mimeType, sizeBytes: img.sizeBytes, width: img.width, height: img.height, altText: img.altText, sortOrder: img.sortOrder, isCover: img.isCover } })
    }
    for (const st of src.stories) {
      const key = st.imageKey ? await copyMedia(st.imageKey, newMediaKey(created.id, 'story'), copied) : null
      await prisma.loveStory.create({ data: { invitationId: created.id, title: st.title, description: st.description, occurredOn: st.occurredOn, imageKey: key, sortOrder: st.sortOrder } })
    }
  } catch (e) {
    await prisma.invitation.delete({ where: { id: created.id } }).catch(() => undefined)
    await deleteMediaQuietly(copied)
    throw e
  }
  return created
}

/** Syarat minimum sebelum undangan boleh tayang. Juga dipakai untuk "perbarui undangan tayang" (membuat snapshot baru). */
export async function publishInvitation(id: string) {
  const inv = await prisma.invitation.findUniqueOrThrow({
    where: { id },
    select: { status: true, template: { select: { status: true, isActive: true } }, couple: { select: { partners: { select: { side: true } } } }, _count: { select: { events: true } } }
  })
  const missing: string[] = []
  if ((inv.couple?.partners.length ?? 0) < 2) missing.push('Informasi kedua mempelai')
  if (inv._count.events < 1) missing.push('Minimal satu acara pernikahan')
  if (inv.template.status !== 'PUBLISHED' || !inv.template.isActive) missing.push('Template yang tersedia')
  if (missing.length) {
    throw createError({ statusCode: 422, statusMessage: 'Undangan belum lengkap.', message: `Belum lengkap: ${missing.join(', ')}.`, data: { missing } })
  }
  // Snapshot = isi yang dilihat tamu. Perubahan setelah ini baru tayang saat dipublikasikan ulang.
  const snapshot = toSnapshot(await buildRenderPayload(id))
  await prisma.invitation.update({
    where: { id },
    data: { status: 'PUBLISHED', publishedAt: inv.status === 'PUBLISHED' ? undefined : new Date(), publishedSnapshot: snapshot as unknown as Prisma.InputJsonValue }
  })
}

export const unpublishInvitation = (id: string) => prisma.invitation.update({ where: { id }, data: { status: 'DRAFT' } })
export const archiveInvitation = (id: string) => prisma.invitation.update({ where: { id }, data: { status: 'ARCHIVED' } })

// ------------------------------------------------------------------ Akses tim (InvitationMember)

export async function listMembers(invitationId: string) {
  const rows = await prisma.invitationMember.findMany({
    where: { invitationId },
    select: { accessLevel: true, createdAt: true, user: { select: { id: true, name: true, email: true } } },
    orderBy: { createdAt: 'asc' }
  })
  return rows.map((m) => ({ ...m.user, accessLevel: m.accessLevel, joinedAt: m.createdAt }))
}

export async function addMember(invitationId: string, input: z.output<typeof memberSchema>) {
  const user = await prisma.user.findUnique({ where: { email: input.email }, select: { id: true, disabledAt: true } })
  if (!user || user.disabledAt) throw httpError(404, 'Pengguna dengan email itu belum terdaftar.')
  const existing = await prisma.invitationMember.findUnique({ where: { invitationId_userId: { invitationId, userId: user.id } }, select: { accessLevel: true } })
  if (existing?.accessLevel === 'OWNER') throw httpError(409, 'Pengguna ini adalah pemilik undangan.')
  await prisma.invitationMember.upsert({
    where: { invitationId_userId: { invitationId, userId: user.id } },
    update: { accessLevel: input.accessLevel },
    create: { invitationId, userId: user.id, accessLevel: input.accessLevel }
  })
}

export async function removeMember(invitationId: string, userId: string) {
  const m = await prisma.invitationMember.findUnique({ where: { invitationId_userId: { invitationId, userId } }, select: { accessLevel: true } })
  if (!m) throw notFound('Anggota')
  if (m.accessLevel === 'OWNER') throw httpError(409, 'Pemilik undangan tidak dapat dikeluarkan.')
  await prisma.invitationMember.delete({ where: { invitationId_userId: { invitationId, userId } } })
}
