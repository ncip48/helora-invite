import { listImages } from '../../../../modules/gallery/gallery.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gallery.view', ACCESS.view)
  return listImages(invitationId)
})
