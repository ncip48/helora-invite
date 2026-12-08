import { ornamentCreateSchema } from '#shared/ornaments/schema'
import { replaceOrnamentFile } from '../../../../modules/ornaments/ornament.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'ornament.update')
  rateLimit(event, 'ornament-upload', { max: 60, windowMs: 60 * 60_000 }, ctx.user.id)
  const { buffer, fields } = await readSingleFile(event)
  const { recolorable } = parse(ornamentCreateSchema.pick({ recolorable: true }), fields)
  await replaceOrnamentFile(getRouterParam(event, 'id')!, buffer, recolorable)
  return { ok: true }
})
