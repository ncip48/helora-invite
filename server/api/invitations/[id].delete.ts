import { deleteInvitation } from '../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.delete', ACCESS.owner)
  await deleteInvitation(invitationId)
  return { ok: true }
})
