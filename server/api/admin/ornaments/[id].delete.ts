import { deleteOrnament } from '../../../modules/ornaments/ornament.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'ornament.delete')
  await deleteOrnament(getRouterParam(event, 'id')!)
  return { ok: true }
})
