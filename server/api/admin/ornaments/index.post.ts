import { ornamentCreateSchema } from '#shared/ornaments/schema'
import { createOrnament } from '../../../modules/ornaments/ornament.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'ornament.create')
  rateLimit(event, 'ornament-upload', { max: 60, windowMs: 60 * 60_000 }, ctx.user.id)
  const { buffer, fields } = await readSingleFile(event)
  const input = parse(ornamentCreateSchema, fields)
  setResponseStatus(event, 201)
  return createOrnament(input, buffer)
})
