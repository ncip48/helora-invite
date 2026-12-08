import { switchRoleSchema } from '#shared/schemas/auth'
import { switchRole } from '../../modules/auth/auth.service'

export default defineEventHandler(async (event) => {
  const ctx = await requireAuth(event)
  return switchRole(ctx, (await parseBody(event, switchRoleSchema)).roleId)
})
