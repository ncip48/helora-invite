import { loginSchema } from '#shared/schemas/auth'
import { login } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  const input = await parseBody(event, loginSchema)
  rateLimit(event, 'login', { max: 8, windowMs: 15 * 60_000 }, input.email)
  rateLimit(event, 'login-ip', { max: 30, windowMs: 15 * 60_000 })
  return login(event, input)
})
