import { resetPasswordSchema } from '#shared/schemas/auth'
import { resetPassword } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  rateLimit(event, 'reset', { max: 10, windowMs: 60 * 60_000 })
  const { token, password } = await parseBody(event, resetPasswordSchema)
  await resetPassword(token, password)
  return { ok: true }
})
