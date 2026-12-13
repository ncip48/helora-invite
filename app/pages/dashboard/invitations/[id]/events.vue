<script setup lang="ts">
import { Plus, CalendarDays, ArrowUp, ArrowDown, MapPin, Clock } from 'lucide-vue-next'
import { eventSchema } from '#shared/schemas/invitation'
import { TIMEZONES } from '#shared/utils/datetime'
import type { WeddingEventDto } from '#shared/types/invitation'

definePageMeta({ permission: 'event.view' })

const { invitation, refresh, canEdit } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const base = computed(() => `/api/invitations/${invitation.value.id}/events`)
const { data: events, refresh: refreshEvents } = await useFetch<WeddingEventDto[]>(base, { default: () => [] })
const tzLabel = (v: string) => TIMEZONES.find((t) => t.value === v)?.label ?? ''

const open = ref(false)
const editingId = ref<string | null>(null)
const blank = () => ({ name: '', date: '', startTime: '', endTime: '', timezone: 'Asia/Jakarta', venueName: '', address: '', mapsUrl: '', latitude: '', longitude: '', description: '' })
const form = reactive(blank())
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openDialog(e?: WeddingEventDto) {
  editingId.value = e?.id ?? null
  Object.assign(form, e
    ? { ...blank(), ...e, endTime: e.endTime ?? '', mapsUrl: e.mapsUrl ?? '', latitude: e.latitude?.toString() ?? '', longitude: e.longitude?.toString() ?? '', description: e.description ?? '' }
    : blank())
  errors.value = {}
  open.value = true
}

async function save() {
  errors.value = {}
  const parsed = eventSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(editingId.value ? `${base.value}/${editingId.value}` : base.value, { method: editingId.value ? 'PATCH' : 'POST', body: form })
    toast.show('Acara disimpan.')
    open.value = false
    await Promise.all([refreshEvents(), refresh()])
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}

async function remove(e: WeddingEventDto) {
  if (!(await confirm({ title: `Hapus "${e.name}"?`, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`${base.value}/${e.id}`, { method: 'DELETE' }); toast.show('Acara dihapus.'); await Promise.all([refreshEvents(), refresh()]) }
  catch (err) { toast.show(apiError(err).message) }
}

async function move(index: number, delta: -1 | 1) {
  const ids = events.value.map((e) => e.id)
  const target = index + delta
  if (target < 0 || target >= ids.length) return
    ;[ids[index], ids[target]] = [ids[target]!, ids[index]!]
  try { await $fetch(`${base.value}/reorder`, { method: 'PUT', body: { ids } }); await refreshEvents() }
  catch (err) { toast.show(apiError(err).message) }
}
const writable = computed(() => canEdit.value)
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="page-lead !mt-0">Akad, resepsi, dan rangkaian acara lainnya. Urutan di sini menjadi urutan di undangan.
      </p>
      <button v-if="writable && can('event.create')" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah acara
      </button>
    </div>

    <div class="mt-6 grid gap-4">
      <UiEmptyState v-if="!events.length" title="Belum ada acara"
        text="Tambahkan minimal satu acara agar undangan bisa dipublikasikan." :icon="CalendarDays" />
      <article v-for="(e, i) in events" :key="e.id" class="card card-pad">
        <div class="flex flex-wrap items-start justify-between gap-3">
          <div class="min-w-0">
            <h2 class="text-lg font-extrabold">{{ e.name }}</h2>
            <p class="mt-1 flex items-center gap-2 text-sm font-semibold">
              <Clock class="icon text-muted" aria-hidden="true" /> {{ formatDateId(e.date) }}, {{ e.startTime
              }}<template v-if="e.endTime"> – {{ e.endTime }}</template>
              {{ tzLabel(e.timezone) }}
            </p>
            <p class="mt-1 flex items-start gap-2 text-sm">
              <MapPin class="icon mt-0.5 text-muted" aria-hidden="true" /> <span><strong>{{ e.venueName
              }}</strong><br>{{ e.address
                  }}</span>
            </p>
            <a v-if="e.mapsUrl" :href="e.mapsUrl" class="link mt-2 inline-block" target="_blank"
              rel="noopener noreferrer">Buka di
              Google Maps</a>
          </div>
          <div v-if="writable" class="flex shrink-0 items-center gap-1.5">
            <button class="icon-btn-plain !size-9" :disabled="i === 0" aria-label="Naikkan urutan" @click="move(i, -1)">
              <ArrowUp class="icon" aria-hidden="true" />
            </button>
            <button class="icon-btn-plain !size-9" :disabled="i === events.length - 1" aria-label="Turunkan urutan"
              @click="move(i, 1)">
              <ArrowDown class="icon" aria-hidden="true" />
            </button>
            <button v-if="can('event.update')" class="btn btn-ghost btn-xs" @click="openDialog(e)">Ubah</button>
            <button v-if="can('event.delete')" class="btn btn-danger btn-xs" @click="remove(e)">Hapus</button>
          </div>
        </div>
        <p v-if="e.description" class="mt-3 text-sm text-muted">{{ e.description }}</p>
      </article>
    </div>

    <UiDialog v-model="open" :title="editingId ? 'Ubah acara' : 'Tambah acara'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama acara" for="e-name" :error="errors.name">
          <input id="e-name" v-model="form.name" class="input" list="event-names"
            :aria-invalid="errors.name ? true : undefined">
          <datalist id="event-names">
            <option value="Akad Nikah" />
            <option value="Resepsi" />
            <option value="Ngunduh Mantu" />
          </datalist>
        </FormsFormField>
        <div class="grid grid-cols-2 gap-3">
          <FormsFormField label="Tanggal" for="e-date" :error="errors.date"><input id="e-date" v-model="form.date"
              class="input" type="date" :aria-invalid="errors.date ? true : undefined"></FormsFormField>
          <FormsFormField label="Zona waktu" for="e-tz"><select id="e-tz" v-model="form.timezone" class="input">
              <option v-for="t in TIMEZONES" :key="t.value" :value="t.value">{{ t.label }}</option>
            </select></FormsFormField>
          <FormsFormField label="Jam mulai" for="e-start" :error="errors.startTime"><input id="e-start"
              v-model="form.startTime" class="input" type="time" :aria-invalid="errors.startTime ? true : undefined">
          </FormsFormField>
          <FormsFormField label="Jam selesai" for="e-end" :error="errors.endTime"><input id="e-end"
              v-model="form.endTime" class="input" type="time" :aria-invalid="errors.endTime ? true : undefined">
          </FormsFormField>
        </div>
        <FormsFormField label="Nama tempat" for="e-venue" :error="errors.venueName"><input id="e-venue"
            v-model="form.venueName" class="input" :aria-invalid="errors.venueName ? true : undefined"></FormsFormField>
        <FormsFormField label="Alamat" for="e-addr" :error="errors.address"><textarea id="e-addr" v-model="form.address"
            class="input textarea" :aria-invalid="errors.address ? true : undefined" />
        </FormsFormField>
        <FormsFormField label="Tautan Google Maps" for="e-maps" :error="errors.mapsUrl"
          hint="Opsional. Harus diawali https://"><input id="e-maps" v-model="form.mapsUrl" class="input"
            inputmode="url" :aria-invalid="errors.mapsUrl ? true : undefined"></FormsFormField>
        <div class="grid grid-cols-2 gap-3">
          <FormsFormField label="Latitude" for="e-lat" :error="errors.latitude"><input id="e-lat"
              v-model="form.latitude" class="input" inputmode="decimal"></FormsFormField>
          <FormsFormField label="Longitude" for="e-lng" :error="errors.longitude"><input id="e-lng"
              v-model="form.longitude" class="input" inputmode="decimal"></FormsFormField>
        </div>
        <FormsFormField label="Keterangan" for="e-desc" :error="errors.description"><textarea id="e-desc"
            v-model="form.description" class="input textarea" maxlength="500" /></FormsFormField>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" @click="open = false">Batal</button>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">Simpan</button>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
