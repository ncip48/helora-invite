import { storySchema } from '#shared/schemas/content'
import { createStory } from '../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'story.create', ACCESS.edit)
  setResponseStatus(event, 201)
  return createStory(invitationId, await parseBody(event, storySchema))
})
