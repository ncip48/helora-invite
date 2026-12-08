import { changePasswordSchema } from '#shared/schemas/auth'
import { changePassword } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  const ctx = await requireAuth(event)
  rateLimit(event, 'change-password', { max: 10, windowMs: 15 * 60_000 }, ctx.user.id)
  await changePassword(ctx, await parseBody(event, changePasswordSchema))
  return { ok: true }
})
