import { listAvailable } from '../../modules/templates/template.service'

/** Template yang boleh dipilih saat membuat undangan. */
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.view')
  return listAvailable()
})
