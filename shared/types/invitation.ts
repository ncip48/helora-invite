export type InvitationStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'
export type InvitationAccessLevel = 'OWNER' | 'EDITOR' | 'GUEST_MANAGER' | 'VIEWER'

export interface InvitationSummary {
  id: string
  title: string
  slug: string
  status: InvitationStatus
  publishedAt: string | null
  updatedAt: string
  templateId: string
  template: { id: string; name: string }
  coupleNames: string | null
  eventDate: string | null
  accessLevel: InvitationAccessLevel | null
  coverUrl: string | null
  /** Hanya pada detail undangan tayang: ada perubahan yang belum dipublikasikan. */
  pendingChanges?: boolean
  completion: { couple: boolean; events: boolean }
}

export interface WeddingEventDto {
  id: string; name: string; date: string; startTime: string; endTime: string | null; timezone: string
  venueName: string; address: string; mapsUrl: string | null; latitude: number | null; longitude: number | null
  description: string | null; sortOrder: number
}

export interface GalleryImageDto { id: string; url: string; width: number | null; height: number | null; altText: string | null; sortOrder: number; isCover: boolean; sizeBytes: number }
export interface LoveStoryDto { id: string; title: string; description: string; date: string | null; imageUrl: string | null; sortOrder: number }
export interface GiftDto { id: string; type: 'BANK' | 'EWALLET' | 'ADDRESS'; provider: string | null; accountNumber: string | null; accountHolder: string | null; description: string | null; address: string | null; sortOrder: number }
