import { setRolePermissionsSchema } from '#shared/schemas/rbac'
import { setRolePermissions } from '../../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'role.update')
  await setRolePermissions(ctx, getRouterParam(event, 'id')!, (await parseBody(event, setRolePermissionsSchema)).permissions)
  return { ok: true }
})
