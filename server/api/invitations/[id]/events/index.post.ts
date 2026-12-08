import { eventSchema } from '#shared/schemas/invitation'
import { createEvent } from '../../../../modules/events/event.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'event.create', ACCESS.edit)
  setResponseStatus(event, 201)
  return createEvent(invitationId, await parseBody(event, eventSchema))
})
