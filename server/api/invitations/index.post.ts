import { createInvitationSchema } from '#shared/schemas/invitation'
import { createInvitation } from '../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'invitation.create')
  rateLimit(event, 'invitation-create', { max: 30, windowMs: 60 * 60_000 }, ctx.user.id)
  setResponseStatus(event, 201)
  return createInvitation(ctx, await parseBody(event, createInvitationSchema))
})
