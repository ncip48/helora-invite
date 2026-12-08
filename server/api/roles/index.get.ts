import { listRoles } from '../../modules/rbac/rbac.service'

// user.view ikut diizinkan: dialog user butuh daftar role.
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'role.view', 'user.view')
  return listRoles()
})
