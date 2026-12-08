import { listWishes } from '../../../../modules/wishes/wish.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'wish.view', ACCESS.view)
  return listWishes(invitationId)
})
