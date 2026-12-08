import { getTemplate } from '../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.create', 'template.update', 'template.delete', 'template.publish', 'template.archive')
  return getTemplate(getRouterParam(event, 'id')!)
})
