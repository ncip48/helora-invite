import { publishInvitation } from '../../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.publish', ACCESS.owner)
  await publishInvitation(invitationId)
  return { ok: true }
})
