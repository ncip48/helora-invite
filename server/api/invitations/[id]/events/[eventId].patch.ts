import { eventSchema } from '#shared/schemas/invitation'
import { updateEvent } from '../../../../modules/events/event.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'event.update', ACCESS.edit)
  return updateEvent(invitationId, getRouterParam(event, 'eventId')!, await parseBody(event, eventSchema))
})
