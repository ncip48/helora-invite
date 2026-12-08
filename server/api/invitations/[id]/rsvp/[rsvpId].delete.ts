import { deleteRsvp } from '../../../../modules/rsvp/rsvp.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'rsvp.delete', ACCESS.guests)
  await deleteRsvp(invitationId, getRouterParam(event, 'rsvpId')!)
  return { ok: true }
})
