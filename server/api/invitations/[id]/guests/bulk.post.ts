import { bulkGuestSchema } from '#shared/schemas/guest'
import { createGuestsBulk } from '../../../../modules/guests/guest.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'guest.create', ACCESS.guests)
  return createGuestsBulk(invitationId, await parseBody(event, bulkGuestSchema))
})
