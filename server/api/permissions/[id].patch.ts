import { updatePermissionSchema } from '#shared/schemas/rbac'
import { updatePermission } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'permission.update')
  await updatePermission(getRouterParam(event, 'id')!, await parseBody(event, updatePermissionSchema))
  return { ok: true }
})
