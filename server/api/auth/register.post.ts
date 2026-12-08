import { registerSchema } from '#shared/schemas/auth'
import { register } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  rateLimit(event, 'register', { max: 5, windowMs: 60 * 60_000 })
  return register(event, await parseBody(event, registerSchema))
})
