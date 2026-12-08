import { reorderSchema } from '#shared/schemas/invitation'
import { reorderImages } from '../../../../modules/gallery/gallery.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'gallery.update', ACCESS.edit)
  await reorderImages(invitationId, (await parseBody(event, reorderSchema)).ids)
  return { ok: true }
})
