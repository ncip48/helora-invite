import { buildRenderPayload } from '../../../modules/render/render.service'

// Preview milik anggota undangan (termasuk saat DRAFT). Endpoint publik terpisah dibuat di Phase 7.
export default defineEventHandler(async (event) => {
  const { invitationId } = await guardInvitation(event, 'invitation.view', ACCESS.view)
  setHeader(event, 'Cache-Control', 'no-store')
  return buildRenderPayload(invitationId)
})
