<script setup lang="ts">
import { coupleSchema } from '#shared/schemas/invitation'

definePageMeta({ permission: 'couple.view' })

interface Person { photoUrl: string | null; saved: boolean; fullName: string; nickname: string | null; fatherName: string | null; motherName: string | null; childOrder: number | null; instagram: string | null }
interface CoupleDto { introduction: string | null; quote: string | null; groom: Person; bride: Person }

const { invitation, refresh, canEdit } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { data } = await useFetch<CoupleDto>(`/api/invitations/${invitation.value.id}/couple`)

const person = (p?: Person) => ({ fullName: p?.fullName ?? '', nickname: p?.nickname ?? '', fatherName: p?.fatherName ?? '', motherName: p?.motherName ?? '', childOrder: p?.childOrder?.toString() ?? '', instagram: p?.instagram ?? '' })
const make = () => ({ introduction: data.value?.introduction ?? '', quote: data.value?.quote ?? '', groom: person(data.value?.groom), bride: person(data.value?.bride) })
const form = reactive(make())
const initial = ref(JSON.stringify(form))
const dirty = computed(() => JSON.stringify(form) !== initial.value)
useDirtyGuard(dirty)

const errors = ref<Record<string, string>>({})
const saving = ref(false)
const writable = computed(() => canEdit.value && can('couple.update'))
const err = (side: 'groom' | 'bride', f: string) => errors.value[`${side}.${f}`]

async function save() {
  errors.value = {}
  const parsed = coupleSchema.safeParse(form)
  if (!parsed.success) {
    errors.value = Object.fromEntries(parsed.error.issues.map((i) => [i.path.join('.'), i.message]).reverse())
    return
  }
  saving.value = true
  try {
    await $fetch(`/api/invitations/${invitation.value.id}/couple`, { method: 'PUT', body: parsed.data })
    initial.value = JSON.stringify(form)
    savedOnce.value = true
    await refresh()
    toast.show('Informasi mempelai disimpan.')
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}

// ---- Foto mempelai (butuh data mempelai tersimpan dulu)
const photos = reactive({ groom: data.value?.groom.photoUrl ?? null, bride: data.value?.bride.photoUrl ?? null })
const savedOnce = ref(!!data.value?.groom.saved || !!data.value?.bride.saved)
const photoInput = ref<HTMLInputElement | null>(null)
const photoBusy = ref<string | null>(null)
let photoSide: 'groom' | 'bride' = 'groom'
const sideParam = (s: 'groom' | 'bride') => s.toUpperCase()
const photoUrl = computed(() => `/api/invitations/${invitation.value.id}/couple/photo`)
function pickPhoto(side: 'groom' | 'bride') { photoSide = side; photoInput.value?.click() }
async function onPhoto(files: FileList | null) {
  const file = files?.[0]
  if (photoInput.value) photoInput.value.value = ''
  if (!file) return
  const problem = checkImageFile(file)
  if (problem) { toast.show(problem); return }
  photoBusy.value = photoSide
  try {
    const r = await $fetch<{ photoUrl: string | null }>(photoUrl.value, { method: 'PUT', query: { side: sideParam(photoSide) }, body: imageForm(file) })
    photos[photoSide] = r.photoUrl
    toast.show('Foto diperbarui.')
  } catch (e) { toast.show(apiError(e).message) } finally { photoBusy.value = null }
}
async function removePhoto(side: 'groom' | 'bride') {
  try { await $fetch(photoUrl.value, { method: 'DELETE', query: { side: sideParam(side) } }); photos[side] = null; toast.show('Foto dihapus.') }
  catch (e) { toast.show(apiError(e).message) }
}

const SIDES = [{ key: 'groom', title: 'Mempelai Pria' }, { key: 'bride', title: 'Mempelai Wanita' }] as const
</script>

<template>
  <form class="grid gap-6" novalidate @submit.prevent="save">
    <input ref="photoInput" class="sr-only" type="file" :accept="ACCEPTED_IMAGE_TYPES" aria-label="Pilih foto mempelai"
      @change="onPhoto(($event.target as HTMLInputElement).files)">
    <div class="flex items-center justify-between gap-3">
      <p class="page-lead !mt-0">Foto sampul diatur di tab Galeri. Foto mempelai dapat diunggah setelah data disimpan.
      </p>
      <span v-if="dirty" class="badge badge-accent shrink-0">Belum disimpan</span>
    </div>
    <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>

    <div class="grid gap-6 md:grid-cols-2">
      <fieldset v-for="s in SIDES" :key="s.key" class="card card-pad grid content-start gap-4" :disabled="!writable">
        <legend class="sr-only">{{ s.title }}</legend>
        <h2 class="text-lg font-extrabold" aria-hidden="true">{{ s.title }}</h2>
        <div class="flex items-center gap-4">
          <img v-if="photos[s.key]" :src="photos[s.key]!" :alt="`Foto ${s.title}`"
            class="size-20 rounded-full object-cover">
          <span v-else class="avatar !size-20 !text-xl" aria-hidden="true">{{ (form[s.key].nickname ||
            form[s.key].fullName || '?').slice(0, 1).toUpperCase() }}</span>
          <span v-if="writable" class="flex flex-wrap gap-2">
            <button type="button" class="btn btn-ghost btn-xs" :disabled="!savedOnce || photoBusy === s.key"
              @click="pickPhoto(s.key)">{{ photos[s.key] ? 'Ganti foto' : 'Unggah foto' }}</button>
            <button v-if="photos[s.key]" type="button" class="btn btn-ghost btn-xs"
              @click="removePhoto(s.key)">Hapus</button>
          </span>
        </div>
        <FormsFormField label="Nama lengkap" :for="`${s.key}-full`" :error="err(s.key, 'fullName')"><input
            :id="`${s.key}-full`" v-model="form[s.key].fullName" class="input" autocomplete="off"
            :aria-invalid="err(s.key, 'fullName') ? true : undefined"></FormsFormField>
        <FormsFormField label="Nama panggilan" :for="`${s.key}-nick`" :error="err(s.key, 'nickname')"><input
            :id="`${s.key}-nick`" v-model="form[s.key].nickname" class="input"></FormsFormField>
        <FormsFormField label="Nama ayah" :for="`${s.key}-father`" :error="err(s.key, 'fatherName')"><input
            :id="`${s.key}-father`" v-model="form[s.key].fatherName" class="input"></FormsFormField>
        <FormsFormField label="Nama ibu" :for="`${s.key}-mother`" :error="err(s.key, 'motherName')"><input
            :id="`${s.key}-mother`" v-model="form[s.key].motherName" class="input"></FormsFormField>
        <div class="grid grid-cols-2 gap-3">
          <FormsFormField label="Anak ke-" :for="`${s.key}-order`" :error="err(s.key, 'childOrder')"><input
              :id="`${s.key}-order`" v-model="form[s.key].childOrder" class="input" inputmode="numeric">
          </FormsFormField>
          <FormsFormField label="Instagram" :for="`${s.key}-ig`" :error="err(s.key, 'instagram')"><input
              :id="`${s.key}-ig`" v-model="form[s.key].instagram" class="input" placeholder="username">
          </FormsFormField>
        </div>
      </fieldset>
    </div>

    <fieldset class="card card-pad grid max-w-3xl gap-4" :disabled="!writable">
      <legend class="sr-only">Pengantar dan kutipan</legend>
      <FormsFormField label="Pengantar" for="intro" :error="errors.introduction"
        hint="Ditampilkan di bagian pembuka undangan."><textarea id="intro" v-model="form.introduction"
          class="input textarea" maxlength="1000" /></FormsFormField>
      <FormsFormField label="Kutipan" for="quote" :error="errors.quote"><textarea id="quote" v-model="form.quote"
          class="input textarea" maxlength="300" /></FormsFormField>
    </fieldset>

    <button v-if="writable" class="btn btn-primary btn-sm justify-self-start" type="submit"
      :disabled="saving || !dirty">
      <span v-if="saving" class="spinner" aria-hidden="true" />Simpan
    </button>
  </form>
</template>
