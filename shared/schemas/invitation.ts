import { z } from 'zod'
import { RESERVED_SLUGS, SLUG_REGEX } from '../utils/slug'
import { TIMEZONE_IDS } from '../utils/datetime'

/** '' (field form kosong) dianggap tidak diisi. */
const blank = (v: unknown) => (v === '' || v === null ? undefined : v)
const optText = (max: number) => z.preprocess(blank, z.string().trim().max(max, `Maksimal ${max} karakter.`).optional())
const optNumber = (min: number, max: number) => z.preprocess(blank, z.coerce.number({ invalid_type_error: 'Harus berupa angka.' }).min(min).max(max).optional())
const httpUrl = z.string().trim().max(500).url('URL tidak valid.').refine((u) => /^https?:\/\//i.test(u), 'URL harus diawali http:// atau https://')

export const slugSchema = z
  .string().trim().toLowerCase()
  .min(3, 'Slug minimal 3 karakter.').max(60, 'Slug maksimal 60 karakter.')
  .regex(SLUG_REGEX, 'Gunakan huruf kecil, angka, dan tanda hubung (tanpa spasi).')
  .refine((s) => !RESERVED_SLUGS.has(s), 'Slug ini tidak tersedia.')

const title = z.string().trim().min(3, 'Judul minimal 3 karakter.').max(120, 'Judul maksimal 120 karakter.')
const idField = z.string().min(1, 'Wajib dipilih.').max(64)

export const createInvitationSchema = z.object({ title, slug: z.preprocess(blank, slugSchema.optional()), templateId: idField })
export const updateInvitationSchema = z.object({ title, slug: slugSchema, templateId: idField })
export const slugQuerySchema = z.object({ slug: z.string().trim().toLowerCase().max(60), exceptId: z.string().max(64).optional() })

const person = z.object({
  fullName: z.string().trim().min(2, 'Nama lengkap minimal 2 karakter.').max(100),
  nickname: optText(50),
  fatherName: optText(100),
  motherName: optText(100),
  childOrder: z.preprocess(blank, z.coerce.number().int('Harus bilangan bulat.').min(1).max(20).optional()),
  instagram: z.preprocess(blank, z.string().trim().regex(/^@?[A-Za-z0-9._]{1,30}$/, 'Username Instagram tidak valid.').optional())
})
export const coupleSchema = z.object({ introduction: optText(1000), quote: optText(300), groom: person, bride: person })

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Format jam HH:mm.')
export const eventSchema = z
  .object({
    name: z.string().trim().min(2, 'Nama acara minimal 2 karakter.').max(80),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Tanggal wajib diisi.').refine((d) => !Number.isNaN(Date.parse(d)), 'Tanggal tidak valid.'),
    startTime: time,
    endTime: z.preprocess(blank, time.optional()),
    timezone: z.enum(TIMEZONE_IDS),
    venueName: z.string().trim().min(2, 'Nama tempat minimal 2 karakter.').max(120),
    address: z.string().trim().min(5, 'Alamat minimal 5 karakter.').max(300),
    mapsUrl: z.preprocess(blank, httpUrl.optional()),
    latitude: optNumber(-90, 90),
    longitude: optNumber(-180, 180),
    description: optText(500)
  })
  .refine((e) => !e.endTime || e.endTime > e.startTime, { path: ['endTime'], message: 'Jam selesai harus setelah jam mulai.' })
  .refine((e) => (e.latitude === undefined) === (e.longitude === undefined), { path: ['longitude'], message: 'Isi latitude dan longitude bersamaan.' })

export const reorderSchema = z.object({ ids: z.array(z.string().max(64)).min(1).max(50) })
export const memberSchema = z.object({
  email: z.string().trim().toLowerCase().email('Format email tidak valid.').max(254),
  accessLevel: z.enum(['EDITOR', 'GUEST_MANAGER', 'VIEWER'])
})
export type EventInput = z.output<typeof eventSchema>
