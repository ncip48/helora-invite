import { z } from 'zod'

const blank = (v: unknown) => (v === '' || v === null ? undefined : v)
/** Teks satu baris: buang karakter kontrol, rapatkan spasi. */
export const cleanLine = (s: string) => s.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim()
/** Teks multi-baris: pertahankan newline, batasi baris kosong beruntun. */
export const cleanText = (s: string) => s.replace(/\r\n?/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()

const line = (min: number, max: number, label: string) =>
  z.string({ required_error: `${label} wajib diisi.` }).transform(cleanLine).pipe(z.string().min(min, `${label} minimal ${min} karakter.`).max(max, `${label} maksimal ${max} karakter.`))
const optLine = (max: number) => z.preprocess(blank, z.string().transform(cleanLine).pipe(z.string().max(max, `Maksimal ${max} karakter.`)).optional())

export const GUEST_LIMIT = 500
export const DELIVERY_STATUSES = ['NOT_SENT', 'SENT', 'OPENED'] as const
export const ATTENDANCE = ['ATTENDING', 'NOT_ATTENDING', 'MAYBE'] as const

export const guestSchema = z.object({
  name: line(2, 100, 'Nama'), groupName: optLine(50), category: optLine(50),
  deliveryStatus: z.enum(DELIVERY_STATUSES).optional()
})

/** Satu nama per baris; format opsional "Nama, Grup". */
export const bulkGuestSchema = z.object({
  names: z.string().max(20_000).transform((s) => s.split(/\r?\n/).map(cleanLine).filter(Boolean)).pipe(z.array(z.string().min(2, 'Setiap nama minimal 2 karakter.').max(160)).min(1, 'Isi minimal satu nama.').max(100, 'Maksimal 100 nama sekali tambah.')),
  groupName: optLine(50), category: optLine(50)
})

// ---- Publik (tanpa login): input tak tepercaya
const guestToken = z.preprocess(blank, z.string().regex(/^[A-Za-z0-9_-]{8,40}$/).optional())
export const rsvpSubmitSchema = z.object({
  name: line(2, 80, 'Nama'),
  status: z.enum(ATTENDANCE, { errorMap: () => ({ message: 'Pilih konfirmasi kehadiran.' }) }),
  guestCount: z.preprocess(blank, z.coerce.number().int().min(1, 'Minimal 1 orang.').max(10, 'Maksimal 10 orang.').default(1)),
  guestToken,
  website: z.string().max(200).optional() // honeypot: harus kosong
})
export const wishSubmitSchema = z.object({
  name: line(2, 60, 'Nama'),
  message: z.string({ required_error: 'Ucapan wajib diisi.' }).transform(cleanText).pipe(z.string().min(3, 'Ucapan minimal 3 karakter.').max(500, 'Ucapan maksimal 500 karakter.')),
  guestToken,
  website: z.string().max(200).optional()
})
export const wishVisibilitySchema = z.object({ hidden: z.boolean() })
export const publicWishesQuerySchema = z.object({ cursor: z.string().max(40).optional() })
export const rsvpListQuerySchema = z.object({ status: z.enum(ATTENDANCE).optional() })
