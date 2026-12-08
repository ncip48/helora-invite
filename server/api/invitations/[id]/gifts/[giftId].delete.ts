import { deleteGift } from '../../../../modules/gifts/gift.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gift.update', ACCESS.edit)
  await deleteGift(invitationId, getRouterParam(event, 'giftId')!)
  return { ok: true }
})
