import { categorySchema } from '#shared/schemas/template'
import { createCategory } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template-category.create')
  setResponseStatus(event, 201)
  return createCategory(await parseBody(event, categorySchema))
})
