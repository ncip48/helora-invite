import { listOrnaments } from '../../../modules/ornaments/ornament.service'

// Daftar ornamen kustom untuk halaman admin dan picker builder.
export default defineEventHandler(async (event) => {
  await requirePermission(event, 'ornament.view', 'ornament.create', 'ornament.update', 'ornament.delete', 'template.update')
  return listOrnaments()
})
