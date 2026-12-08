import { listTemplates } from '../../../modules/templates/template.service'

// Daftar lengkap (termasuk draft) hanya untuk pengelola template — template.view saja (Invitation Owner) tidak cukup.
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'template.create', 'template.update', 'template.delete', 'template.publish', 'template.archive')
  return listTemplates()
})
