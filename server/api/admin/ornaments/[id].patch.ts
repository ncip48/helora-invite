import { ornamentUpdateSchema } from '#shared/ornaments/schema'
import { updateOrnament } from '../../../modules/ornaments/ornament.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'ornament.update')
  await updateOrnament(getRouterParam(event, 'id')!, await parseBody(event, ornamentUpdateSchema))
  return { ok: true }
})
