<script setup lang="ts">
import { Mail, Plus, Trash2 } from 'lucide-vue-next'
import { ALL_PERMISSIONS } from '#shared/constants/permissions'

// Style guide khusus development. Di production halaman ini 404.
if (!import.meta.dev) throw createError({ statusCode: 404, statusMessage: 'Not Found' })
definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Design System' })

// Hanya untuk melihat layout dashboard sebelum auth dibangun (Phase 2). Tidak pernah aktif di production.
const { user } = useAuth()
user.value = {
  id: 'dev', name: 'Dev Preview', email: 'dev@helora.test', avatar: null,
  roles: [{ id: '1', slug: 'super-administrator', name: 'Super Administrator' }, { id: '2', slug: 'invitation-owner', name: 'Invitation Owner' }],
  activeRole: { id: '1', slug: 'super-administrator', name: 'Super Administrator' },
  permissions: ALL_PERMISSIONS.map((p) => p.slug)
}

const toast = useToast()
const { confirm } = useConfirm()
async function demoConfirm() {
  const ok = await confirm({ title: 'Hapus undangan ini?', description: 'Tindakan ini tidak dapat dibatalkan.', confirmLabel: 'Hapus', danger: true })
  toast.show(ok ? 'Dikonfirmasi.' : 'Dibatalkan.')
}
const tab = ref('a')
</script>

<template>
  <div class="content content-wide">
    <p class="crumb">Development</p>
    <h1 class="page-title">Design system</h1>
    <p class="page-lead">Komponen dasar Helora. Semua gaya berasal dari kelas @apply di main.css.</p>

    <h2 class="section-label">Tombol</h2>
    <div class="flex flex-wrap gap-3">
      <button class="btn btn-primary btn-sm">
        <Plus class="icon" /> Primary
      </button>
      <button class="btn btn-dark btn-sm">Dark</button>
      <button class="btn btn-ghost">Ghost</button>
      <button class="btn btn-danger btn-sm">
        <Trash2 class="icon" /> Danger
      </button>
      <button class="btn btn-primary btn-xs">Kecil</button>
      <button class="btn btn-dark btn-sm" @click="toast.show('Toast berhasil ditampilkan.')">Toast</button>
      <button class="btn btn-danger btn-sm" @click="demoConfirm">Dialog konfirmasi</button>
    </div>

    <h2 class="section-label">Form & badge</h2>
    <div class="card card-pad grid max-w-lg gap-4">
      <FormsFormField label="Nama" for="n1"><input id="n1" class="input" placeholder="Contoh: Andika"></FormsFormField>
      <FormsFormField label="Dengan error" for="n2" error="Field ini wajib diisi."><input id="n2" class="input"
          aria-invalid="true"></FormsFormField>
      <FormsFormField label="Catatan" for="n3" hint="Maksimal 200 karakter."><textarea id="n3" class="input textarea" />
      </FormsFormField>
      <div class="flex flex-wrap gap-2">
        <span class="badge">Draft</span><span class="badge badge-success">Published</span>
        <span class="badge badge-accent">Template</span><span class="badge badge-ink">Owner</span><span
          class="badge badge-danger">Arsip</span>
      </div>
    </div>

    <h2 class="section-label">Tab & tabel</h2>
    <div class="tabs" role="tablist">
      <button class="tab" role="tab" :aria-selected="tab === 'a'" @click="tab = 'a'">Informasi</button>
      <button class="tab" role="tab" :aria-selected="tab === 'b'" @click="tab = 'b'">Acara</button>
    </div>
    <div class="table-wrap mt-4">
      <table class="table">
        <thead>
          <tr>
            <th>Undangan</th>
            <th>Status</th>
            <th>Tanggal</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td data-label="Undangan"><strong>Andika & Sarah</strong></td>
            <td data-label="Status"><span class="badge badge-success">Published</span></td>
            <td data-label="Tanggal">12 Des 2026</td>
          </tr>
          <tr>
            <td data-label="Undangan"><strong>Raka & Dewi</strong></td>
            <td data-label="Status"><span class="badge">Draft</span></td>
            <td data-label="Tanggal">—</td>
          </tr>
        </tbody>
      </table>
    </div>

    <h2 class="section-label">Empty state</h2>
    <UiEmptyState title="Belum ada undangan" text="Buat undangan pertama Anda untuk mulai membagikan kebahagiaan."
      :icon="Mail">
      <button class="btn btn-primary btn-sm">
        <Plus class="icon" /> Buat undangan
      </button>
    </UiEmptyState>
  </div>
</template>
