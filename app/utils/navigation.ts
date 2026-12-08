import {
  LayoutDashboard, Mail, PlusCircle, Heart, CalendarDays, Images, BookHeart, Gift, Music,
  Users, MessageSquareHeart, ShieldCheck, KeyRound, UserCog, LayoutTemplate, Tags, Settings, Flower2
} from 'lucide-vue-next'
import type { Component } from 'vue'

export interface NavContext {
  /** Undangan yang sedang dipilih (konteks menu "Pengelolaan Undangan"). */
  invitationId: string | null
}

export interface NavItem {
  key: string
  label: string
  icon: Component
  /** Permission yang dibutuhkan; kosong = semua user yang login. */
  permission?: string
  /** Modul belum dibangun → tidak ditampilkan (hapus flag saat modulnya rilis). */
  hidden?: boolean
  to: (ctx: NavContext) => string
}

export interface NavGroup {
  key: string
  label: string
  items: NavItem[]
}

/** Item konteks-undangan: tanpa undangan terpilih, arahkan ke halaman pemilihan undangan. */
const inInvitation = (segment: string) => (ctx: NavContext) =>
  ctx.invitationId
    ? `/dashboard/invitations/${ctx.invitationId}/${segment}`
    : `/dashboard/invitations/select?next=${segment}`

export const NAV_GROUPS: NavGroup[] = [
  {
    key: 'workspace',
    label: 'Workspace',
    items: [
      { key: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, to: () => '/dashboard' },
      { key: 'invitations', label: 'Undangan Saya', icon: Mail, permission: 'invitation.view', to: () => '/dashboard/invitations' },
      { key: 'invitation-new', label: 'Buat Undangan', icon: PlusCircle, permission: 'invitation.create', to: () => '/dashboard/invitations/new' }
    ]
  },
  {
    key: 'invitation',
    label: 'Pengelolaan Undangan',
    items: [
      { key: 'couple', label: 'Informasi Mempelai', icon: Heart, permission: 'couple.view', to: inInvitation('couple') },
      { key: 'events', label: 'Acara Pernikahan', icon: CalendarDays, permission: 'event.view', to: inInvitation('events') },
      { key: 'gallery', label: 'Galeri Foto', icon: Images, permission: 'gallery.view', to: inInvitation('gallery') },
      { key: 'story', label: 'Love Story', icon: BookHeart, permission: 'story.view', to: inInvitation('story') },
      { key: 'gifts', label: 'Hadiah Pernikahan', icon: Gift, permission: 'gift.view', to: inInvitation('gifts') },
      { key: 'music', label: 'Musik', icon: Music, permission: 'music.view', to: inInvitation('music') },
      { key: 'guests', label: 'Daftar Tamu', icon: Users, permission: 'guest.view', to: inInvitation('guests') },
      { key: 'rsvp', label: 'RSVP & Ucapan', icon: MessageSquareHeart, permission: 'rsvp.view', to: inInvitation('rsvp') }
    ]
  },
  {
    key: 'admin',
    label: 'Administrasi Sistem',
    items: [
      { key: 'users', label: 'Users', icon: UserCog, permission: 'user.view', to: () => '/dashboard/admin/users' },
      { key: 'roles', label: 'Roles', icon: ShieldCheck, permission: 'role.view', to: () => '/dashboard/admin/roles' },
      { key: 'permissions', label: 'Permissions', icon: KeyRound, permission: 'permission.view', to: () => '/dashboard/admin/permissions' },
      { key: 'templates', label: 'Templates', icon: LayoutTemplate, permission: 'template.update', to: () => '/dashboard/admin/templates' },
      { key: 'template-categories', label: 'Template Categories', icon: Tags, permission: 'template-category.view', to: () => '/dashboard/admin/template-categories' },
      { key: 'ornaments', label: 'Ornamen', icon: Flower2, permission: 'ornament.view', to: () => '/dashboard/admin/ornaments' },
      { key: 'settings', label: 'System Settings', icon: Settings, permission: 'settings.view', to: () => '/dashboard/admin/settings' }
    ]
  }
]
