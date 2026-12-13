<script setup lang="ts">
import { Plus, Users, Copy, ListPlus, RefreshCw } from 'lucide-vue-next'
import { guestSchema } from '#shared/schemas/guest'

interface Guest { id: string; name: string; groupName: string | null; category: string | null; token: string; deliveryStatus: 'NOT_SENT' | 'SENT' | 'OPENED'; rsvp: { status: 'ATTENDING' | 'NOT_ATTENDING' | 'MAYBE'; guestCount: number } | null }

definePageMeta({ permission: 'guest.view' })

const { invitation, canManageGuests } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const origin = useRequestURL().origin
const base = computed(() => `/api/invitations/${invitation.value.id}/guests`)
const { data: guests, refresh } = await useFetch<Guest[]>(base, { default: () => [] })

const writable = computed(() => canManageGuests.value)
const search = ref('')
const group = ref('')
const groups = computed(() => [...new Set(guests.value.map((g) => g.groupName).filter((g): g is string => !!g))].sort())
const rows = computed(() => guests.value.filter((g) =>
  (!group.value || g.groupName === group.value) && (!search.value || `${g.name} ${g.groupName ?? ''} ${g.category ?? ''}`.toLowerCase().includes(search.value.toLowerCase()))))

const link = (g: Guest) => `${origin}/i/${invitation.value.slug}?to=${g.token}`
async function copyLink(g: Guest) {
  try { await navigator.clipboard.writeText(link(g)); toast.show('Tautan personal disalin.') } catch { toast.show(link(g), 8000) }
}
const DELIVERY = { NOT_SENT: 'Belum dikirim', SENT: 'Terkirim', OPENED: 'Dibuka' } as const
const RSVP_LABEL = { ATTENDING: ['badge badge-success', 'Hadir'], NOT_ATTENDING: ['badge badge-danger', 'Tidak hadir'], MAYBE: ['badge badge-accent', 'Ragu'] } as const

// ---- tambah / ubah
const open = ref(false)
const editing = ref<Guest | null>(null)
const form = reactive({ name: '', groupName: '', category: '' })
const errors = ref<Record<string, string>>({})
const saving = ref(false)
function openDialog(g?: Guest) { editing.value = g ?? null; Object.assign(form, { name: g?.name ?? '', groupName: g?.groupName ?? '', category: g?.category ?? '' }); errors.value = {}; open.value = true }
async function save() {
  errors.value = {}
  const parsed = guestSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(editing.value ? `${base.value}/${editing.value.id}` : base.value, { method: editing.value ? 'PATCH' : 'POST', body: form })
    open.value = false; toast.show('Tamu disimpan.'); await refresh()
  } catch (e) { const a = apiError(e); errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message } } finally { saving.value = false }
}
async function setDelivery(g: Guest, status: Guest['deliveryStatus']) {
  try { await $fetch(`${base.value}/${g.id}`, { method: 'PATCH', body: { name: g.name, groupName: g.groupName ?? '', category: g.category ?? '', deliveryStatus: status } }); await refresh() }
  catch (e) { toast.show(apiError(e).message) }
}
async function remove(g: Guest) {
  if (!(await confirm({ title: `Hapus ${g.name}?`, description: g.rsvp ? 'RSVP tamu ini ikut terhapus.' : undefined, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`${base.value}/${g.id}`, { method: 'DELETE' }); toast.show('Tamu dihapus.'); await refresh() } catch (e) { toast.show(apiError(e).message) }
}
async function regenerate(g: Guest) {
  if (!(await confirm({ title: `Buat tautan baru untuk ${g.name}?`, description: 'Tautan lama langsung tidak berlaku. Gunakan jika tautan bocor atau salah kirim.', confirmLabel: 'Buat tautan baru' }))) return
  try { await $fetch(`${base.value}/${g.id}/regenerate-token`, { method: 'POST' }); toast.show('Tautan baru dibuat.'); await refresh() } catch (e) { toast.show(apiError(e).message) }
}

// ---- tambah banyak
const bulkOpen = ref(false)
const bulk = reactive({ names: '', groupName: '', category: '' })
const bulkError = ref('')
async function saveBulk() {
  bulkError.value = ''
  saving.value = true
  try {
    const r = await $fetch<{ created: number; skipped: number }>(`${base.value}/bulk`, { method: 'POST', body: bulk })
    bulkOpen.value = false; bulk.names = ''
    toast.show(`${r.created} tamu ditambahkan${r.skipped ? `, ${r.skipped} dilewati (nama sudah ada)` : ''}.`, 5000)
    await refresh()
  } catch (e) { const a = apiError(e); bulkError.value = a.fieldErrors.names ?? a.message } finally { saving.value = false }
}
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="page-lead !mt-0">{{ guests.length }} tamu. Tiap tamu punya tautan personal yang menampilkan namanya di
        undangan.</p>
      <div v-if="writable && can('guest.create')" class="flex gap-2">
        <button class="btn btn-ghost" @click="bulkOpen = true">
          <ListPlus class="icon" aria-hidden="true" /> Tambah banyak
        </button>
        <button class="btn btn-primary btn-sm" @click="openDialog()">
          <Plus class="icon" aria-hidden="true" /> Tambah tamu
        </button>
      </div>
    </div>
    <div v-if="invitation.status !== 'PUBLISHED'" class="alert alert-info mt-4">Tautan personal baru bisa dibuka tamu
      setelah undangan dipublikasikan.</div>

    <div v-if="guests.length" class="mt-5 flex flex-wrap gap-3">
      <input v-model="search" type="search" class="input max-w-xs" placeholder="Cari nama, grup, kategori"
        aria-label="Cari tamu">
      <select v-model="group" class="input max-w-[200px]" aria-label="Filter grup">
        <option value="">Semua grup</option>
        <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
      </select>
    </div>

    <div class="mt-5">
      <UiEmptyState v-if="!guests.length" title="Belum ada tamu"
        text="Tambahkan tamu satu per satu, atau tempel daftar nama sekaligus." :icon="Users" />
      <p v-else-if="!rows.length" class="card card-pad text-sm text-muted">Tidak ada tamu yang cocok.</p>
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Grup</th>
              <th>Pengiriman</th>
              <th>RSVP</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="g in rows" :key="g.id">
              <td data-label="Nama"><strong>{{ g.name }}</strong><span v-if="g.category"
                  class="block text-[13px] text-muted">{{ g.category }}</span></td>
              <td data-label="Grup">{{ g.groupName ?? '—' }}</td>
              <td data-label="Pengiriman">
                <select v-if="writable && can('guest.update')" class="input !h-9 !w-auto !py-0 text-sm"
                  :value="g.deliveryStatus" :aria-label="`Status pengiriman ${g.name}`"
                  @change="setDelivery(g, ($event.target as HTMLSelectElement).value as Guest['deliveryStatus'])">
                  <option v-for="(l, k) in DELIVERY" :key="k" :value="k">{{ l }}</option>
                </select>
                <template v-else>{{ DELIVERY[g.deliveryStatus] }}</template>
              </td>
              <td data-label="RSVP"><span v-if="g.rsvp" :class="RSVP_LABEL[g.rsvp.status][0]">{{
                RSVP_LABEL[g.rsvp.status][1]
                  }}<template v-if="g.rsvp.status === 'ATTENDING'"> · {{ g.rsvp.guestCount }}</template></span><span
                  v-else class="text-muted">Belum</span></td>
              <td data-label="Aksi">
                <span class="inline-flex flex-wrap justify-end gap-1.5">
                  <button class="btn btn-ghost btn-xs" @click="copyLink(g)">
                    <Copy class="icon" aria-hidden="true" /> Salin tautan
                  </button>
                  <template v-if="writable">
                    <button v-if="can('guest.update')" class="btn btn-ghost btn-xs" @click="openDialog(g)">Ubah</button>
                    <button v-if="can('guest.update')" class="icon-btn-plain !size-[34px]"
                      :aria-label="`Buat tautan baru untuk ${g.name}`" title="Buat tautan baru" @click="regenerate(g)">
                      <RefreshCw class="icon" aria-hidden="true" />
                    </button>
                    <button v-if="can('guest.delete')" class="btn btn-danger btn-xs" @click="remove(g)">Hapus</button>
                  </template>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <UiDialog v-model="open" :title="editing ? 'Ubah tamu' : 'Tambah tamu'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama" for="gu-name" :error="errors.name"><input id="gu-name" v-model="form.name"
            class="input" maxlength="100" :aria-invalid="errors.name ? true : undefined"></FormsFormField>
        <FormsFormField label="Grup" for="gu-group" :error="errors.groupName"
          hint="Opsional. Contoh: Keluarga, Kantor, Teman SMA"><input id="gu-group" v-model="form.groupName"
            class="input" list="group-list" maxlength="50"><datalist id="group-list">
            <option v-for="g in groups" :key="g" :value="g" />
          </datalist></FormsFormField>
        <FormsFormField label="Kategori" for="gu-cat" :error="errors.category" hint="Opsional. Contoh: VIP, Reguler">
          <input id="gu-cat" v-model="form.category" class="input" maxlength="50">
        </FormsFormField>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="open = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Simpan</button></div>
      </form>
    </UiDialog>

    <UiDialog v-model="bulkOpen" title="Tambah banyak tamu"
      description="Satu nama per baris. Untuk menentukan grup per tamu, tulis “Nama, Grup”.">
      <form class="grid gap-4" novalidate @submit.prevent="saveBulk">
        <FormsFormField label="Daftar nama" for="bk-names" :error="bulkError"><textarea id="bk-names"
            v-model="bulk.names" class="input textarea min-h-40"
            placeholder="Budi Santoso, Keluarga&#10;Siti Aminah, Kantor" /></FormsFormField>
        <div class="grid grid-cols-2 gap-3">
          <FormsFormField label="Grup bawaan" for="bk-group"><input id="bk-group" v-model="bulk.groupName" class="input"
              maxlength="50"></FormsFormField>
          <FormsFormField label="Kategori" for="bk-cat"><input id="bk-cat" v-model="bulk.category" class="input"
              maxlength="50"></FormsFormField>
        </div>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="bulkOpen = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Tambahkan</button></div>
      </form>
    </UiDialog>
  </div>
</template>
