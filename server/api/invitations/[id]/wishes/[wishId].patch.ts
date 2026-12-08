import { wishVisibilitySchema } from '#shared/schemas/guest'
import { setWishHidden } from '../../../../modules/wishes/wish.service'

// Menyembunyikan ucapan memakai izin wish.delete (katalog tidak memiliki wish.update).
export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'wish.delete', ACCESS.guests)
  await setWishHidden(invitationId, getRouterParam(event, 'wishId')!, (await parseBody(event, wishVisibilitySchema)).hidden)
  return { ok: true }
})
