import { ALL_PERMISSIONS, type PermissionModule, type PermissionSlug } from './permissions'

export interface SystemRoleDefinition {
  slug: string
  name: string
  description: string
  /** '*' = seluruh permission (termasuk yang ditambahkan nanti). */
  permissions: PermissionSlug[] | '*'
}

const all = (module: PermissionModule): PermissionSlug[] =>
  ALL_PERMISSIONS.filter((p) => p.module === module).map((p) => p.slug)

/** Seed awal. Role ini bisa dikelola/ditambah lewat dashboard — bukan daftar permanen. */
export const SYSTEM_ROLES: SystemRoleDefinition[] = [
  {
    slug: 'super-administrator',
    name: 'Super Administrator',
    description: 'Akses penuh ke seluruh sistem.',
    permissions: '*'
  },
  {
    slug: 'administrator',
    name: 'Administrator',
    description: 'Mengelola platform, pengguna, role, dan template.',
    permissions: [
      ...all('user'),
      'role.view', 'role.create', 'role.update', 'role.assign',
      'permission.view',
      ...all('template'),
      ...all('template-category'), ...all('ornament'),
      'invitation.view', 'invitation.manage-all',
      'settings.view'
    ]
  },
  {
    slug: 'template-administrator',
    name: 'Template Administrator',
    description: 'Mengelola template, kategori, dan ketersediaan template.',
    permissions: [...all('template'), ...all('template-category'), ...all('ornament')]
  },
  {
    slug: 'invitation-owner',
    name: 'Invitation Owner',
    description: 'Membuat dan mengelola seluruh konten undangan miliknya, termasuk publish.',
    permissions: [
      ...all('invitation').filter((s) => s !== 'invitation.manage-all'),
      ...all('couple'), ...all('event'), ...all('gallery'), ...all('story'),
      ...all('gift'), ...all('music'), ...all('guest'), ...all('rsvp'), ...all('wish'),
      'template.view'
    ]
  },
  {
    slug: 'invitation-editor',
    name: 'Invitation Editor',
    description: 'Mengelola konten undangan yang diberikan aksesnya.',
    permissions: [
      'invitation.view', 'invitation.update',
      ...all('couple'), ...all('event'), ...all('gallery'), ...all('story'),
      'gift.view', 'gift.update', 'music.view', 'music.update',
      'template.view'
    ]
  },
  {
    slug: 'guest-manager',
    name: 'Guest Manager',
    description: 'Mengelola daftar tamu, RSVP, dan ucapan.',
    permissions: ['invitation.view', ...all('guest'), ...all('rsvp'), ...all('wish')]
  }
]
