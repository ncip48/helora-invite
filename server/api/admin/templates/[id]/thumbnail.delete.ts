import { removeThumbnail } from '../../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.update')
  await removeThumbnail(getRouterParam(event, 'id')!)
  return { ok: true }
})
