import { getCouple } from '../../../modules/couples/couple.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'couple.view', ACCESS.view)
  return getCouple(invitationId)
})
