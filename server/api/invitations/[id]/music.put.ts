import { musicSchema } from '#shared/schemas/content'
import { saveMusic } from '../../../modules/music/music.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'music.update', ACCESS.edit)
  return saveMusic(invitationId, await parseBody(event, musicSchema))
})
