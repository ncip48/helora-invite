import { duplicateInvitation } from '../../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  await requirePermission(event, 'invitation.create')
  const { ctx, invitationId } = await guardInvitation(event, 'invitation.view', ACCESS.edit)
  setResponseStatus(event, 201)
  return duplicateInvitation(ctx, invitationId)
})
