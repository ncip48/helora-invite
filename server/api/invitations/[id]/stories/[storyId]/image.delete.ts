import { removeStoryImage } from '../../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'story.update', ACCESS.edit)
  await removeStoryImage(invitationId, getRouterParam(event, 'storyId')!)
  return { ok: true }
})
