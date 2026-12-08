import { deleteTemplate } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.delete')
  await deleteTemplate(getRouterParam(event, 'id')!)
  return { ok: true }
})
