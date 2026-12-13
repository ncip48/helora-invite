<script setup lang="ts">
import { musicSchema } from '#shared/schemas/content'

definePageMeta({ permission: 'music.view' })

interface MusicDto { enabled: boolean; title: string | null; artist: string | null; audioUrl: string | null; autoplay: boolean; loop: boolean }
const { invitation, canEdit } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const url = computed(() => `/api/invitations/${invitation.value.id}/music`)
const { data } = await useFetch<MusicDto>(url)

const make = () => ({ enabled: data.value?.enabled ?? false, title: data.value?.title ?? '', artist: data.value?.artist ?? '', audioUrl: data.value?.audioUrl ?? '', autoplay: data.value?.autoplay ?? true, loop: data.value?.loop ?? true })
const form = reactive(make())
const initial = ref(JSON.stringify(form))
const dirty = computed(() => JSON.stringify(form) !== initial.value)
useDirtyGuard(dirty)

const errors = ref<Record<string, string>>({})
const saving = ref(false)
const writable = computed(() => canEdit.value && can('music.update'))
const previewable = computed(() => /^https:\/\//i.test(form.audioUrl))

async function save() {
  errors.value = {}
  const parsed = musicSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(url.value, { method: 'PUT', body: form })
    initial.value = JSON.stringify(form)
    toast.show('Pengaturan musik disimpan.')
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}
</script>

<template>
  <form class="grid max-w-2xl gap-6" novalidate @submit.prevent="save">
    <div class="alert alert-info">Browser memblokir pemutaran otomatis sebelum tamu berinteraksi. Undangan menyediakan
      tombol play/pause dan memulai musik saat tamu membuka undangan. Gunakan lagu yang hak pemakaiannya jelas.</div>
    <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
    <fieldset class="card card-pad grid gap-4" :disabled="!writable">
      <legend class="sr-only">Musik latar</legend>
      <div class="flex items-center justify-between gap-3"><label class="check text-base font-bold"><input
            v-model="form.enabled" type="checkbox"> Aktifkan musik latar</label><span v-if="dirty"
          class="badge badge-accent">Belum disimpan</span></div>
      <FormsFormField label="URL audio (https)" for="m-url" :error="errors.audioUrl"
        hint="Tautan langsung ke file audio, mis. https://cdn.contoh.com/lagu.mp3"><input id="m-url"
          v-model="form.audioUrl" class="input" inputmode="url" :aria-invalid="errors.audioUrl ? true : undefined">
      </FormsFormField>
      <div class="grid gap-4 sm:grid-cols-2">
        <FormsFormField label="Judul lagu" for="m-title" :error="errors.title"><input id="m-title" v-model="form.title"
            class="input" maxlength="100"></FormsFormField>
        <FormsFormField label="Artis" for="m-artist" :error="errors.artist"><input id="m-artist" v-model="form.artist"
            class="input" maxlength="100"></FormsFormField>
      </div>
      <label class="check"><input v-model="form.autoplay" type="checkbox"> Coba putar otomatis saat undangan
        dibuka</label>
      <label class="check"><input v-model="form.loop" type="checkbox"> Ulangi terus (loop)</label>
      <audio v-if="previewable" :src="form.audioUrl" controls preload="none" class="w-full" :loop="form.loop">Browser
        Anda tidak mendukung audio.</audio>
    </fieldset>
    <button v-if="writable" class="btn btn-primary btn-sm justify-self-start" type="submit"
      :disabled="saving || !dirty"><span v-if="saving" class="spinner" aria-hidden="true" />Simpan</button>
  </form>
</template>
