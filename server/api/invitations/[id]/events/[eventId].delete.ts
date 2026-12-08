import { deleteEvent } from '../../../../modules/events/event.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'event.delete', ACCESS.edit)
  await deleteEvent(invitationId, getRouterParam(event, 'eventId')!)
  return { ok: true }
})
