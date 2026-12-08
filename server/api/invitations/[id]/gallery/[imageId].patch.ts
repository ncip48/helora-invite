import { galleryAltSchema } from '#shared/schemas/content'
import { updateAlt } from '../../../../modules/gallery/gallery.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gallery.update', ACCESS.edit)
  await updateAlt(invitationId, getRouterParam(event, 'imageId')!, (await parseBody(event, galleryAltSchema)).altText)
  return { ok: true }
})
