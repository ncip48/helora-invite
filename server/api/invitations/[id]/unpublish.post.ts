import { unpublishInvitation } from '../../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.unpublish', ACCESS.owner)
  await unpublishInvitation(invitationId)
  return { ok: true }
})
