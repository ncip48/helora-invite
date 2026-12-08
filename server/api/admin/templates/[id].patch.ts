import { updateTemplateSchema } from '#shared/schemas/template'
import { updateTemplate } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.update')
  await updateTemplate(getRouterParam(event, 'id')!, await parseBody(event, updateTemplateSchema))
  return { ok: true }
})
