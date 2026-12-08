import { uploadImage } from '../../../../modules/gallery/gallery.service'

export default defineEventHandler(async (event) => {
  const { invitationId, ctx } = await guardInvitation(event, 'gallery.upload', ACCESS.edit)
  rateLimit(event, 'upload', { max: 120, windowMs: 60 * 60_000 }, ctx.user.id)
  const { buffer, fields } = await readSingleFile(event)
  setResponseStatus(event, 201)
  return uploadImage(invitationId, buffer, fields.altText)
})
