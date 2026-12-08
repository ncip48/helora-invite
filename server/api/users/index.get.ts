import { listUsersQuerySchema } from '#shared/schemas/rbac'
import { listUsers } from '../../modules/users/users.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'user.view')
  const { q, page } = parseQuery(event, listUsersQuerySchema)
  return listUsers(q, page)
})
