import { guestSchema } from '#shared/schemas/guest'
import { updateGuest } from '../../../../modules/guests/guest.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'guest.update', ACCESS.guests)
  await updateGuest(invitationId, getRouterParam(event, 'guestId')!, await parseBody(event, guestSchema))
  return { ok: true }
})
