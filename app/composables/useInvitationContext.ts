import type { InjectionKey, Ref, ComputedRef } from 'vue'
import type { InvitationSummary } from '#shared/types/invitation'

export interface InvitationContext {
  invitation: Ref<InvitationSummary>
  refresh: () => Promise<void>
  /** Boleh mengubah konten (akses level-undangan EDITOR/OWNER). Permission spesifik tetap dicek per fitur. */
  canEdit: ComputedRef<boolean>
  isOwner: ComputedRef<boolean>
  /** Boleh mengelola tamu/RSVP/ucapan (OWNER atau GUEST_MANAGER, atau manage-all). */
  canManageGuests: ComputedRef<boolean>
}
export const INVITATION_CONTEXT: InjectionKey<InvitationContext> = Symbol('invitation')

export function useInvitationContext(): InvitationContext {
  const ctx = inject(INVITATION_CONTEXT)
  if (!ctx) throw new Error('useInvitationContext harus dipakai di dalam halaman undangan.')
  return ctx
}
