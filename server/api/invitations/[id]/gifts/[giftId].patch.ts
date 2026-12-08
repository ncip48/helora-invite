import { giftSchema } from '#shared/schemas/content'
import { updateGift } from '../../../../modules/gifts/gift.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gift.update', ACCESS.edit)
  return updateGift(invitationId, getRouterParam(event, 'giftId')!, await parseBody(event, giftSchema))
})
