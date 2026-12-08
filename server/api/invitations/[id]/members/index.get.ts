import { listMembers } from '../../../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.update', ACCESS.owner)
  return listMembers(invitationId)
})
