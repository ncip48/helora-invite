import { deleteRole } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'role.delete')
  await deleteRole(getRouterParam(event, 'id')!)
  return { ok: true }
})
