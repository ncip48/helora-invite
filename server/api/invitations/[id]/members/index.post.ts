import { memberSchema } from '#shared/schemas/invitation'
import { addMember } from '../../../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId, ctx } = await guardInvitation(event, 'invitation.update', ACCESS.owner)
  rateLimit(event, 'member-add', { max: 20, windowMs: 60 * 60_000 }, ctx.user.id)
  await addMember(invitationId, await parseBody(event, memberSchema))
  return { ok: true }
})
