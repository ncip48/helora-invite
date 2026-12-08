/* Seed idempoten: aman dijalankan berulang. Template & undangan demo ditambahkan di Phase 3 dan 5. */
import { PrismaClient } from '@prisma/client'
import argon2 from 'argon2'
import { ALL_PERMISSIONS } from '../shared/constants/permissions'
import { SYSTEM_ROLES } from '../shared/constants/roles'

const prisma = new PrismaClient()
const isProd = process.env.NODE_ENV === 'production'

function secret(name: string, devDefault: string): string {
  const value = process.env[name]
  if (value) return value
  if (isProd) throw new Error(`${name} wajib diisi di production.`)
  return devDefault
}

const hash = (pw: string) => argon2.hash(pw, { type: argon2.argon2id })

async function main() {
  // 1. Permission
  for (const p of ALL_PERMISSIONS) {
    await prisma.permission.upsert({
      where: { slug: p.slug },
      update: { name: p.name, module: p.module, action: p.action },
      create: { slug: p.slug, name: p.name, module: p.module, action: p.action }
    })
  }
  const permissions = await prisma.permission.findMany({ select: { id: true, slug: true } })
  const permissionId = new Map(permissions.map((p) => [p.slug, p.id]))

  // 2. Role sistem + role-permission. Hanya menambah; tidak mencabut permission yang
  //    ditambahkan admin lewat dashboard.
  for (const def of SYSTEM_ROLES) {
    const role = await prisma.role.upsert({
      where: { slug: def.slug },
      update: { name: def.name, description: def.description, isSystem: true },
      create: { slug: def.slug, name: def.name, description: def.description, isSystem: true }
    })
    const slugs = def.permissions === '*' ? ALL_PERMISSIONS.map((p) => p.slug) : def.permissions
    await prisma.rolePermission.createMany({
      data: slugs.map((s) => ({ roleId: role.id, permissionId: permissionId.get(s)! })),
      skipDuplicates: true
    })
  }

  // 3. Akun awal. Password hanya diset saat akun dibuat.
  const accounts = [
    {
      email: process.env.SEED_ADMIN_EMAIL ?? 'admin@helora.test',
      name: 'Admin Helora',
      password: secret('SEED_ADMIN_PASSWORD', 'admin12345'),
      roles: ['super-administrator', 'template-administrator']
    },
    {
      email: process.env.SEED_DEMO_EMAIL ?? 'demo@helora.test',
      name: 'Demo Pengguna',
      password: secret('SEED_DEMO_PASSWORD', 'demo12345'),
      roles: ['invitation-owner', 'invitation-editor']
    }
  ]
  for (const acc of accounts) {
    const existing = await prisma.user.findUnique({ where: { email: acc.email } })
    const user =
      existing ??
      (await prisma.user.create({
        data: { email: acc.email, name: acc.name, passwordHash: await hash(acc.password), emailVerifiedAt: new Date() }
      }))
    for (const slug of acc.roles) {
      const role = await prisma.role.findUniqueOrThrow({ where: { slug } })
      await prisma.userRole.upsert({
        where: { userId_roleId: { userId: user.id, roleId: role.id } },
        update: {},
        create: { userId: user.id, roleId: role.id }
      })
    }
  }
  // 4. Template awal (renderer-nya didaftarkan di registry kode pada Phase 5).
  const category = await prisma.templateCategory.upsert({
    where: { slug: 'pernikahan' }, update: {}, create: { name: 'Pernikahan', slug: 'pernikahan' }
  })
  const templates = [
    { key: 'classic-elegant', name: 'Classic Elegant', description: 'Tipografi serif, nuansa krem dan emas yang hangat.' },
    { key: 'modern-minimalist', name: 'Modern Minimalist', description: 'Bersih, lega, dan fokus pada foto.' }
  ]
  for (const t of templates) {
    await prisma.template.upsert({
      where: { key: t.key },
      update: { renderer: t.key },
      create: { ...t, renderer: t.key, slug: t.key, categoryId: category.id, status: 'PUBLISHED', isActive: true }
    })
  }

  // 5. Undangan demo milik demo user (dibuat sekali; tidak menimpa perubahan).
  const demo = await prisma.user.findUniqueOrThrow({ where: { email: accounts[1]!.email } })
  const classic = await prisma.template.findUniqueOrThrow({ where: { key: 'classic-elegant' } })
  if (!(await prisma.invitation.findUnique({ where: { slug: 'andika-dan-sarah' } }))) {
    const day = (h: number, m: number) => new Date(Date.UTC(2027, 5, 12, h - 7, m)) // 12 Jun 2027, WIB
    await prisma.invitation.create({
      data: {
        title: 'Pernikahan Andika & Sarah', slug: 'andika-dan-sarah', ownerId: demo.id, templateId: classic.id,
        status: 'PUBLISHED', publishedAt: new Date(),
        members: { create: { userId: demo.id, accessLevel: 'OWNER' } },
        couple: {
          create: {
            introduction: 'Dengan memohon rahmat Allah SWT, kami mengundang Anda untuk hadir di hari bahagia kami.',
            quote: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri.',
            partners: {
              create: [
                { side: 'GROOM', fullName: 'Andika Pratama', nickname: 'Andika', fatherName: 'Bapak Hendra', motherName: 'Ibu Ratna', childOrder: 1, instagram: 'andika.pratama' },
                { side: 'BRIDE', fullName: 'Sarah Kusuma', nickname: 'Sarah', fatherName: 'Bapak Wahyu', motherName: 'Ibu Lestari', childOrder: 2, instagram: 'sarah.kusuma' }
              ]
            }
          }
        },
        events: {
          create: [
            { name: 'Akad Nikah', startsAt: day(9, 0), endsAt: day(10, 0), timezone: 'Asia/Jakarta', venueName: 'Masjid Al-Ikhlas', address: 'Jl. Merdeka No. 10, Bandung', mapsUrl: 'https://maps.google.com/?q=Bandung', sortOrder: 0 },
            { name: 'Resepsi', startsAt: day(11, 0), endsAt: day(14, 0), timezone: 'Asia/Jakarta', venueName: 'Gedung Serbaguna Pelangi', address: 'Jl. Asia Afrika No. 25, Bandung', sortOrder: 1 }
          ]
        }
      }
    })
  }

  console.log(`Seed selesai: ${ALL_PERMISSIONS.length} permission, ${SYSTEM_ROLES.length} role, ${accounts.length} akun.`)
}

main().catch((e) => { console.error(e); process.exit(1) }).finally(() => prisma.$disconnect())
