import { createTemplateSchema } from '#shared/schemas/template'
import { createTemplate } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.create')
  setResponseStatus(event, 201)
  return createTemplate(await parseBody(event, createTemplateSchema))
})
