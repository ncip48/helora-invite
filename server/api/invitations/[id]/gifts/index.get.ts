import { listGifts } from '../../../../modules/gifts/gift.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gift.view', ACCESS.view)
  return listGifts(invitationId)
})
