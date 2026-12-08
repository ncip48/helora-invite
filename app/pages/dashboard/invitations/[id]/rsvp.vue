<script setup lang="ts">
import { MessageSquareHeart, EyeOff, Eye, Trash2 } from 'lucide-vue-next'

interface Rsvp { id: string; name: string; status: 'ATTENDING' | 'NOT_ATTENDING' | 'MAYBE'; guestCount: number; createdAt: string; guest: { groupName: string | null } | null }
interface Stats { attending: number; notAttending: number; maybe: number; headcount: number; totalGuests: number; respondedGuests: number }
interface Wish { id: string; name: string; message: string; isHidden: boolean; createdAt: string }

definePageMeta({ permission: 'rsvp.view' })

const { invitation, canManageGuests } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const base = computed(() => `/api/invitations/${invitation.value.id}`)
const { data: rsvp, refresh: refreshRsvp } = await useFetch<{ items: Rsvp[]; stats: Stats }>(() => `${base.value}/rsvp`)
const { data: wishes, refresh: refreshWishes } = await useFetch<Wish[]>(() => `${base.value}/wishes`, { immediate: can('wish.view'), default: () => [] })

const writable = computed(() => canManageGuests.value)
const filter = ref<'ALL' | Rsvp['status']>('ALL')
const rows = computed(() => (rsvp.value?.items ?? []).filter((r) => filter.value === 'ALL' || r.status === filter.value))
const STATUS = { ATTENDING: ['badge badge-success', 'Hadir'], NOT_ATTENDING: ['badge badge-danger', 'Tidak hadir'], MAYBE: ['badge badge-accent', 'Ragu'] } as const
const fmt = (iso: string) => formatUpdated(iso)
const stats = computed(() => rsvp.value?.stats)
const cards = computed(() => stats.value ? [
  { v: stats.value.attending, l: 'Konfirmasi hadir' }, { v: stats.value.headcount, l: 'Total orang hadir' },
  { v: stats.value.notAttending, l: 'Tidak hadir' }, { v: stats.value.maybe, l: 'Masih ragu' },
  { v: `${stats.value.respondedGuests}/${stats.value.totalGuests}`, l: 'Tamu terdaftar yang sudah menjawab' }
] : [])

async function removeRsvp(r: Rsvp) {
  if (!(await confirm({ title: `Hapus RSVP ${r.name}?`, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`${base.value}/rsvp/${r.id}`, { method: 'DELETE' }); toast.show('RSVP dihapus.'); await refreshRsvp() } catch (e) { toast.show(apiError(e).message) }
}
async function toggleHidden(w: Wish) {
  try { await $fetch(`${base.value}/wishes/${w.id}`, { method: 'PATCH', body: { hidden: !w.isHidden } }); toast.show(w.isHidden ? 'Ucapan ditampilkan kembali.' : 'Ucapan disembunyikan dari publik.'); await refreshWishes() } catch (e) { toast.show(apiError(e).message) }
}
async function removeWish(w: Wish) {
  if (!(await confirm({ title: 'Hapus ucapan ini?', description: `Dari ${w.name}. Tindakan ini permanen.`, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`${base.value}/wishes/${w.id}`, { method: 'DELETE' }); toast.show('Ucapan dihapus.'); await refreshWishes() } catch (e) { toast.show(apiError(e).message) }
}
</script>

<template>
  <div>
    <div class="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-4">
      <div v-for="c in cards" :key="c.l" class="stat"><div class="stat-value">{{ c.v }}</div><div class="stat-label">{{ c.l }}</div></div>
    </div>

    <h2 class="section-label">Konfirmasi kehadiran</h2>
    <div class="flex flex-wrap gap-2" role="group" aria-label="Filter RSVP">
      <button v-for="[v, l] in ([['ALL', 'Semua'], ['ATTENDING', 'Hadir'], ['NOT_ATTENDING', 'Tidak hadir'], ['MAYBE', 'Ragu']] as const)" :key="v" class="filter" :aria-pressed="filter === v" @click="filter = v">{{ l }}</button>
    </div>
    <div class="mt-4">
      <UiEmptyState v-if="!rsvp?.items.length" title="Belum ada konfirmasi" text="Konfirmasi tamu akan muncul di sini setelah undangan dipublikasikan dan dibagikan." :icon="MessageSquareHeart" />
      <p v-else-if="!rows.length" class="card card-pad text-sm text-muted">Tidak ada data untuk filter ini.</p>
      <div v-else class="table-wrap">
        <table class="table">
          <thead><tr><th>Nama</th><th>Status</th><th>Jumlah</th><th>Waktu</th><th><span class="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            <tr v-for="r in rows" :key="r.id">
              <td data-label="Nama"><strong>{{ r.name }}</strong><span v-if="r.guest?.groupName" class="block text-[13px] text-muted">{{ r.guest.groupName }}</span></td>
              <td data-label="Status"><span :class="STATUS[r.status][0]">{{ STATUS[r.status][1] }}</span></td>
              <td data-label="Jumlah">{{ r.status === 'ATTENDING' ? `${r.guestCount} orang` : '—' }}</td>
              <td data-label="Waktu">{{ fmt(r.createdAt) }}</td>
              <td data-label="Aksi"><button v-if="writable && can('rsvp.delete')" class="btn btn-danger btn-xs" @click="removeRsvp(r)">Hapus</button></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <template v-if="can('wish.view')">
      <h2 class="section-label">Ucapan & doa ({{ wishes.length }})</h2>
      <p v-if="!wishes.length" class="card card-pad text-sm text-muted">Belum ada ucapan.</p>
      <ul v-else class="grid gap-3">
        <li v-for="w in wishes" :key="w.id" class="card card-pad" :class="w.isHidden && 'opacity-60'">
          <div class="flex flex-wrap items-start justify-between gap-3">
            <div class="min-w-0">
              <p class="font-bold">{{ w.name }} <span v-if="w.isHidden" class="badge badge-danger ml-1">Disembunyikan</span></p>
              <p class="text-xs text-muted">{{ fmt(w.createdAt) }}</p>
            </div>
            <div v-if="writable && can('wish.delete')" class="flex gap-1.5">
              <button class="btn btn-ghost btn-xs" @click="toggleHidden(w)"><Eye v-if="w.isHidden" class="icon" aria-hidden="true" /><EyeOff v-else class="icon" aria-hidden="true" /> {{ w.isHidden ? 'Tampilkan' : 'Sembunyikan' }}</button>
              <button class="icon-btn-plain !size-[34px] hover:!text-danger" aria-label="Hapus ucapan" @click="removeWish(w)"><Trash2 class="icon" aria-hidden="true" /></button>
            </div>
          </div>
          <p class="mt-2 whitespace-pre-line break-words text-sm">{{ w.message }}</p>
        </li>
      </ul>
    </template>
  </div>
</template>
