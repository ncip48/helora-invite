import type { GalleryImageDto, GiftDto, LoveStoryDto, WeddingEventDto, InvitationStatus } from './invitation'
import type { RenderConfig } from '../templates/registry'

export interface RenderPartner {
  fullName: string; nickname: string | null; fatherName: string | null; motherName: string | null
  childOrder: number | null; instagram: string | null; photoUrl: string | null
}
export interface RenderMusic { enabled: boolean; title: string | null; artist: string | null; audioUrl: string | null; autoplay: boolean; loop: boolean }

/** Seluruh data yang dibutuhkan renderer. Dipakai preview dashboard sekarang, dan halaman publik di Phase 7. */
export interface InvitationRenderData {
  title: string
  slug: string
  status: InvitationStatus
  coupleNames: string
  couple: { introduction: string | null; quote: string | null; groom: RenderPartner; bride: RenderPartner }
  events: WeddingEventDto[]
  gallery: GalleryImageDto[]
  stories: LoveStoryDto[]
  gifts: GiftDto[]
  music: RenderMusic | null
  guestName: string | null
  /** Token tamu dari ?to=… (mengikat RSVP ke tamu). Diisi renderer publik di Phase 7. */
  guestToken: string | null
}

export interface RenderPayload { renderer: string; config: RenderConfig; data: InvitationRenderData }
