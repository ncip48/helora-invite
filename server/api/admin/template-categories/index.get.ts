import { listCategories } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template-category.view', 'template.create', 'template.update')
  return listCategories()
})
