import { createUserSchema } from '#shared/schemas/rbac'
import { createUser } from '../../modules/users/users.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'user.create')
  const input = await parseBody(event, createUserSchema)
  // Memberi role butuh permission role.assign.
  if (input.roleIds.length) await requirePermission(event, 'role.assign')
  setResponseStatus(event, 201)
  return createUser(ctx, input)
})
