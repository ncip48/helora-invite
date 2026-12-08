import { z } from 'zod'
import { getPublicPayload } from '../../../../modules/render/render.service'

const querySchema = z.object({ to: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/).optional().catch(undefined) })

/**
 * Data undangan untuk pengunjung (tanpa login). Hanya undangan PUBLISHED; selain itu 404.
 * Tidak ada rate limit di sini: dipanggil dari SSR (IP-nya sama untuk semua pengunjung); token tamu 72-bit tidak bisa ditebak.
 */
export default defineEventHandler(async (event) => {
  const { to } = parseQuery(event, querySchema)
  setHeader(event, 'Cache-Control', 'no-store')
  return getPublicPayload(getRouterParam(event, 'slug')!, to)
})
