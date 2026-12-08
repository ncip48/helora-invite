export const STATUS_LABEL = { DRAFT: 'Draft', PUBLISHED: 'Tayang', ARCHIVED: 'Arsip' } as const
export const STATUS_BADGE = { DRAFT: 'badge', PUBLISHED: 'badge badge-success', ARCHIVED: 'badge badge-danger' } as const
export const ACCESS_LABEL = { OWNER: 'Pemilik', EDITOR: 'Editor', GUEST_MANAGER: 'Pengelola tamu', VIEWER: 'Pembaca' } as const

/** "2027-06-12" → "Sabtu, 12 Juni 2027" (tanggal kalender, tidak bergeser oleh zona waktu browser). */
export function formatDateId(date: string): string {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}
export function formatShortDateId(date: string): string {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date(`${date}T00:00:00Z`))
}
export function formatUpdated(iso: string): string {
  return new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
}

/** Pertahanan berlapis: hanya http(s) yang boleh menjadi href (server juga memvalidasi). */
export const safeHttpUrl = (u: string | null | undefined) => (u && /^https?:\/\//i.test(u) ? u : null)
