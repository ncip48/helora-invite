import { listPermissions } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'permission.view', 'role.view')
  return listPermissions()
})
