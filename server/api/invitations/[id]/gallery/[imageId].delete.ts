import { deleteImage } from '../../../../modules/gallery/gallery.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gallery.delete', ACCESS.edit)
  await deleteImage(invitationId, getRouterParam(event, 'imageId')!)
  return { ok: true }
})
