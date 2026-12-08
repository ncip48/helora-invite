import { getUserDetail } from '../../modules/users/users.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'user.view')
  return getUserDetail(getRouterParam(event, 'id')!)
})
