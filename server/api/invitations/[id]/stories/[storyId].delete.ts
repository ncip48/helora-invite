import { deleteStory } from '../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'story.delete', ACCESS.edit)
  await deleteStory(invitationId, getRouterParam(event, 'storyId')!)
  return { ok: true }
})
