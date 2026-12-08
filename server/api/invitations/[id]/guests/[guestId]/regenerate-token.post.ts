import { regenerateToken } from '../../../../../modules/guests/guest.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'guest.update', ACCESS.guests)
  await regenerateToken(invitationId, getRouterParam(event, 'guestId')!)
  return { ok: true }
})
