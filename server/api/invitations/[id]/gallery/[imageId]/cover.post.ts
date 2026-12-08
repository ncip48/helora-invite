import { setCover } from '../../../../../modules/gallery/gallery.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gallery.update', ACCESS.edit)
  await setCover(invitationId, getRouterParam(event, 'imageId')!)
  return { ok: true }
})
