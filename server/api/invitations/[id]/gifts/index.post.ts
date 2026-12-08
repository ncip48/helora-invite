import { giftSchema } from '#shared/schemas/content'
import { createGift } from '../../../../modules/gifts/gift.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gift.update', ACCESS.edit)
  setResponseStatus(event, 201)
  return createGift(invitationId, await parseBody(event, giftSchema))
})
