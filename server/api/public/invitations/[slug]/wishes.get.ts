import { publicWishesQuerySchema } from '#shared/schemas/guest'
import { listPublicWishes } from '../../../../modules/wishes/wish.service'

export default defineEventHandler(async (event) => {
  rateLimit(event, 'public-wishes-read', { max: 120, windowMs: 60_000 }, getRouterParam(event, 'slug') ?? '')
  setHeader(event, 'Cache-Control', 'no-store')
  return listPublicWishes(getRouterParam(event, 'slug')!, parseQuery(event, publicWishesQuerySchema).cursor)
})
