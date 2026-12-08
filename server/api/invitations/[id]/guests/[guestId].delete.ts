import { deleteGuest } from '../../../../modules/guests/guest.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'guest.delete', ACCESS.guests)
  await deleteGuest(invitationId, getRouterParam(event, 'guestId')!)
  return { ok: true }
})
