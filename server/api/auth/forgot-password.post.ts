import { forgotPasswordSchema } from '#shared/schemas/auth'
import { requestPasswordReset } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  rateLimit(event, 'forgot', { max: 5, windowMs: 60 * 60_000 })
  await requestPasswordReset((await parseBody(event, forgotPasswordSchema)).email)
  return { ok: true }
})
