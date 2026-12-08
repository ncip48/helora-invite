import { z } from 'zod'
import { markGuestOpened } from '../../../../modules/render/render.service'

const bodySchema = z.object({ token: z.string().regex(/^[A-Za-z0-9_-]{8,40}$/) })

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')!
  rateLimit(event, 'public-opened', { max: 30, windowMs: 10 * 60_000 }, slug)
  await markGuestOpened(slug, (await parseBody(event, bodySchema)).token)
  return { ok: true }
})
