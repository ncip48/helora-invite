import { reorderSchema } from '#shared/schemas/invitation'
import { reorderEvents } from '../../../../modules/events/event.service'

export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'event.update', ACCESS.edit)
  await reorderEvents(invitationId, (await parseBody(event, reorderSchema)).ids)
  return { ok: true }
})
