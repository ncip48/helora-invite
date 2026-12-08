import { updateProfileSchema } from '#shared/schemas/auth'
import { updateProfile } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  const ctx = await requireAuth(event)
  return updateProfile(ctx, (await parseBody(event, updateProfileSchema)).name)
})
