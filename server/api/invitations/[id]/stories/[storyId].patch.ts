import { storySchema } from '#shared/schemas/content'
import { updateStory } from '../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'story.update', ACCESS.edit)
  return updateStory(invitationId, getRouterParam(event, 'storyId')!, await parseBody(event, storySchema))
})
