import { setStoryImage } from '../../../../../modules/stories/story.service'

export default defineEventHandler(async (event) => {
  const { invitationId, ctx } = await guardInvitation(event, 'story.update', ACCESS.edit)
  rateLimit(event, 'upload', { max: 120, windowMs: 60 * 60_000 }, ctx.user.id)
  const { buffer } = await readSingleFile(event)
  return setStoryImage(invitationId, getRouterParam(event, 'storyId')!, buffer)
})
