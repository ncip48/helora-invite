import { setThumbnail } from '../../../../modules/templates/template.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'template.update')
  rateLimit(event, 'upload', { max: 120, windowMs: 60 * 60_000 }, ctx.user.id)
  const { buffer } = await readSingleFile(event)
  return setThumbnail(getRouterParam(event, 'id')!, buffer)
})
