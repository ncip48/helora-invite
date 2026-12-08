import { slugQuerySchema, slugSchema } from '#shared/schemas/invitation'
import { isSlugAvailable } from '../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'invitation.create', 'invitation.update')
  const { slug, exceptId } = parseQuery(event, slugQuerySchema)
  const valid = slugSchema.safeParse(slug)
  if (!valid.success) return { available: false, reason: valid.error.issues[0]?.message ?? 'Slug tidak valid.' }
  return { available: await isSlugAvailable(valid.data, exceptId), reason: null }
})
