import { updateUserSchema } from '#shared/schemas/rbac'
import { updateUser } from '../../modules/users/users.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'user.update')
  await updateUser(ctx, getRouterParam(event, 'id')!, await parseBody(event, updateUserSchema))
  return { ok: true }
})
