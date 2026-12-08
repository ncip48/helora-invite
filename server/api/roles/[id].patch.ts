import { updateRoleSchema } from '#shared/schemas/rbac'
import { updateRole } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'role.update')
  await updateRole(getRouterParam(event, 'id')!, await parseBody(event, updateRoleSchema))
  return { ok: true }
})
