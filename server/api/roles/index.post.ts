import { createRoleSchema } from '#shared/schemas/rbac'
import { createRole } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'role.create')
  setResponseStatus(event, 201)
  return createRole(await parseBody(event, createRoleSchema))
})
