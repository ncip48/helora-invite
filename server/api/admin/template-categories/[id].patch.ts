import { categorySchema } from '#shared/schemas/template'
import { updateCategory } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template-category.update')
  await updateCategory(getRouterParam(event, 'id')!, await parseBody(event, categorySchema))
  return { ok: true }
})
