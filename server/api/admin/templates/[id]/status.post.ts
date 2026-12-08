import { templateStatusSchema } from '#shared/schemas/template'
import { setTemplateStatus } from '../../../../modules/templates/template.service'

// Publish → template.publish, Archive → template.archive, kembali ke Draft → template.update.
export default defineEventHandler(async (event) => {
  const { status } = await parseBody(event, templateStatusSchema)
  await requirePermission(event, status === 'PUBLISHED' ? 'template.publish' : status === 'ARCHIVED' ? 'template.archive' : 'template.update')
  await setTemplateStatus(getRouterParam(event, 'id')!, status)
  return { ok: true }
})
