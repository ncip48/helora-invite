import { coupleSchema } from '#shared/schemas/invitation'
import { saveCouple } from '../../../modules/couples/couple.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'couple.update', ACCESS.edit)
  await saveCouple(invitationId, await parseBody(event, coupleSchema))
  return { ok: true }
})
