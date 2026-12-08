import { listEvents } from '../../../../modules/events/event.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'event.view', ACCESS.view)
  return listEvents(invitationId)
})
