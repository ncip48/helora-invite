import { wishSubmitSchema } from '#shared/schemas/guest'
import { submitWish } from '../../../../modules/wishes/wish.service'

export default defineEventHandler(async (event) => {
  const slug = getRouterParam(event, 'slug')!
  rateLimit(event, 'public-wish', { max: 5, windowMs: 10 * 60_000 }, slug)
  const input = await parseBody(event, wishSubmitSchema)
  if (input.website) return { ok: true }
  await submitWish(slug, input)
  setResponseStatus(event, 201)
  return { ok: true }
})
