import { removeMember } from '../../../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.update', ACCESS.owner)
  await removeMember(invitationId, getRouterParam(event, 'userId')!)
  return { ok: true }
})
