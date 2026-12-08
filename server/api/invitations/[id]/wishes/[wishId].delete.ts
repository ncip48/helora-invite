import { deleteWish } from '../../../../modules/wishes/wish.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'wish.delete', ACCESS.guests)
  await deleteWish(invitationId, getRouterParam(event, 'wishId')!)
  return { ok: true }
})
