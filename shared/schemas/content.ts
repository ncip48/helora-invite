import { z } from 'zod'

const blank = (v: unknown) => (v === '' || v === null ? undefined : v)
const optText = (max: number) => z.preprocess(blank, z.string().trim().max(max, `Maksimal ${max} karakter.`).optional())
const httpsUrl = z.string().trim().max(500).url('URL tidak valid.').refine((u) => /^https:\/\//i.test(u), 'URL harus diawali https://')

export const GALLERY_LIMIT = 30

export const galleryAltSchema = z.object({ altText: optText(200) })

export const storySchema = z.object({
  title: z.string().trim().min(2, 'Judul minimal 2 karakter.').max(100),
  description: z.string().trim().min(2, 'Deskripsi wajib diisi.').max(1000),
  date: z.preprocess(blank, z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Format tanggal tidak valid.').refine((d) => !Number.isNaN(Date.parse(d)), 'Tanggal tidak valid.').optional())
})

export const GIFT_TYPES = ['BANK', 'EWALLET', 'ADDRESS'] as const
export const giftSchema = z
  .object({
    type: z.enum(GIFT_TYPES),
    provider: optText(60),
    accountNumber: z.preprocess(blank, z.string().trim().regex(/^[0-9][0-9 -]{3,32}[0-9]$/, 'Nomor hanya boleh angka, spasi, atau tanda hubung (5–34 karakter).').optional()),
    accountHolder: optText(100),
    address: optText(300),
    description: optText(300)
  })
  .superRefine((g, ctx) => {
    const need = (field: 'provider' | 'accountNumber' | 'accountHolder' | 'address', msg: string) => {
      if (!g[field]) ctx.addIssue({ code: 'custom', path: [field], message: msg })
    }
    if (g.type === 'ADDRESS') need('address', 'Alamat pengiriman wajib diisi.')
    else {
      need('provider', g.type === 'BANK' ? 'Nama bank wajib diisi.' : 'Nama e-wallet wajib diisi.')
      need('accountNumber', 'Nomor wajib diisi.')
      need('accountHolder', 'Nama pemilik wajib diisi.')
    }
  })

export const musicSchema = z
  .object({
    enabled: z.boolean(),
    title: optText(100),
    artist: optText(100),
    audioUrl: z.preprocess(blank, httpsUrl.optional()),
    autoplay: z.boolean(),
    loop: z.boolean()
  })
  .refine((m) => !m.enabled || !!m.audioUrl, { path: ['audioUrl'], message: 'URL audio wajib diisi jika musik diaktifkan.' })
