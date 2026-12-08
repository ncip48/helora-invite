import { deleteUser } from '../../modules/users/users.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'user.delete')
  await deleteUser(ctx, getRouterParam(event, 'id')!)
  return { ok: true }
})
