import { listStories } from '../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'story.view', ACCESS.view)
  return listStories(invitationId)
})
