import { z } from 'zod'
import { removePartnerPhoto } from '../../../../modules/couples/couple.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'couple.update', ACCESS.edit)
  const { side } = parseQuery(event, z.object({ side: z.enum(['GROOM', 'BRIDE']) }))
  await removePartnerPhoto(invitationId, side)
  return { ok: true }
})
