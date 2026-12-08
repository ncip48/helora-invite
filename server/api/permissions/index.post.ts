import { createPermissionSchema } from '#shared/schemas/rbac'
import { createPermission } from '../../modules/rbac/rbac.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'permission.create')
  setResponseStatus(event, 201)
  return createPermission(await parseBody(event, createPermissionSchema))
})
