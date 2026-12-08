import { guestSchema } from '#shared/schemas/guest'
import { createGuest } from '../../../../modules/guests/guest.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'guest.create', ACCESS.guests)
  setResponseStatus(event, 201)
  return createGuest(invitationId, await parseBody(event, guestSchema))
})
