/** Zona waktu Indonesia (tanpa DST) sehingga offset tetap dan tidak perlu library tambahan. */
export const TIMEZONES = [
  { value: 'Asia/Jakarta', label: 'WIB', offset: 7 },
  { value: 'Asia/Makassar', label: 'WITA', offset: 8 },
  { value: 'Asia/Jayapura', label: 'WIT', offset: 9 }
] as const
export type TimezoneId = (typeof TIMEZONES)[number]['value']
export const TIMEZONE_IDS = TIMEZONES.map((t) => t.value) as [TimezoneId, ...TimezoneId[]]

const offsetMs = (tz: string) => (TIMEZONES.find((t) => t.value === tz)?.offset ?? 7) * 3_600_000

/** Waktu lokal (YYYY-MM-DD + HH:mm di zona tz) → instant UTC. */
export function toInstant(date: string, time: string, tz: string): Date {
  const [y, m, d] = date.split('-').map(Number)
  const [hh, mm] = time.split(':').map(Number)
  return new Date(Date.UTC(y!, m! - 1, d!, hh!, mm!) - offsetMs(tz))
}

/** Instant UTC → bagian tanggal & jam lokal di zona tz. */
export function toLocal(instant: Date | string, tz: string): { date: string; time: string } {
  const iso = new Date(new Date(instant).getTime() + offsetMs(tz)).toISOString()
  return { date: iso.slice(0, 10), time: iso.slice(11, 16) }
}
