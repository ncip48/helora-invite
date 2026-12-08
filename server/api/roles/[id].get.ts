import { getRole } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'role.view')
  return getRole(getRouterParam(event, 'id')!)
})
