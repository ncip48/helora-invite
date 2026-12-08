import { setUserRolesSchema } from '#shared/schemas/rbac'
import { setUserRoles } from '../../../modules/users/users.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'role.assign')
  await setUserRoles(ctx, getRouterParam(event, 'id')!, (await parseBody(event, setUserRolesSchema)).roleIds)
  return { ok: true }
})
