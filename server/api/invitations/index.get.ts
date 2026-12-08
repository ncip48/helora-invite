import { z } from 'zod'
import { listInvitations } from '../../modules/invitations/invitation.service'

export default defineEventHandler(async (event) => {
  const ctx = await requirePermission(event, 'invitation.view')
  const { scope } = parseQuery(event, z.object({ scope: z.enum(['mine', 'all']).default('mine') }))
  return listInvitations(ctx, scope)
})
