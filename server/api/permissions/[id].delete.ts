import { deletePermission } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'permission.delete')
  await deletePermission(getRouterParam(event, 'id')!)
  return { ok: true }
})
