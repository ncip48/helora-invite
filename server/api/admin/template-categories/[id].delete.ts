import { deleteCategory } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template-category.delete')
  await deleteCategory(getRouterParam(event, 'id')!)
  return { ok: true }
})
