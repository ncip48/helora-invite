import { getMusic } from '../../../modules/music/music.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'music.view', ACCESS.view)
  return getMusic(invitationId)
})
