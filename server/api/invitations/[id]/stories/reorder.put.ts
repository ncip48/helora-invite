import { reorderSchema } from '#shared/schemas/invitation'
import { reorderStories } from '../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'story.update', ACCESS.edit)
  await reorderStories(invitationId, (await parseBody(event, reorderSchema)).ids)
  return { ok: true }
})
