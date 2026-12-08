import { getInvitation } from '../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { ctx, invitationId, accessLevel } = await guardInvitation(event, 'invitation.view', ACCESS.view)
  return getInvitation(ctx, invitationId, accessLevel)
})
