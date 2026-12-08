import { listGuests } from '../../../../modules/guests/guest.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'guest.view', ACCESS.view)
  return listGuests(invitationId)
})
