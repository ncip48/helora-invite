import type { H3Event } from 'h3'

interface Hit { count: number; resetAt: number }
const hits = new Map<string, Hit>()

/**
 * Rate limiter in-memory (per proses). Cukup untuk satu instance; untuk multi-instance
 * ganti penyimpanan dengan Redis tanpa mengubah pemanggil.
 */
export function rateLimit(event: H3Event, bucket: string, opts: { max: number; windowMs: number }, extraKey = '') {
  const now = Date.now()
  if (hits.size > 5000) for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k)

  const ip = getRequestIP(event, { xForwardedFor: useRuntimeConfig().trustProxy === 'true' }) ?? 'unknown'
  const key = `${bucket}:${ip}:${extraKey}`
  const hit = hits.get(key)
  if (!hit || hit.resetAt <= now) { hits.set(key, { count: 1, resetAt: now + opts.windowMs }); return }
  if (++hit.count > opts.max) {
    setHeader(event, 'Retry-After', Math.ceil((hit.resetAt - now) / 1000))
    throw httpError(429, 'Terlalu banyak percobaan. Coba lagi beberapa menit lagi.')
  }
}
