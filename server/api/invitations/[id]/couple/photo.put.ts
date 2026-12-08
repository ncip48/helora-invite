import { z } from 'zod'
import { setPartnerPhoto } from '../../../../modules/couples/couple.service'

export default defineEventHandler(async (event) => {
  const { invitationId, ctx } = await guardInvitation(event, 'couple.update', ACCESS.edit)
  rateLimit(event, 'upload', { max: 120, windowMs: 60 * 60_000 }, ctx.user.id)
  const { side } = parseQuery(event, z.object({ side: z.enum(['GROOM', 'BRIDE']) }))
  const { buffer } = await readSingleFile(event)
  return setPartnerPhoto(invitationId, side, buffer)
})
