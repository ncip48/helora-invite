import { updateInvitationSchema } from '#shared/schemas/invitation'
import { updateInvitation } from '../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.update', ACCESS.edit)
  await updateInvitation(invitationId, await parseBody(event, updateInvitationSchema))
  return { ok: true }
})
