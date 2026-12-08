import { rsvpListQuerySchema } from '#shared/schemas/guest'
import { listRsvps } from '../../../../modules/rsvp/rsvp.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'rsvp.view', ACCESS.view)
  return listRsvps(invitationId, parseQuery(event, rsvpListQuerySchema).status)
})
