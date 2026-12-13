<script setup lang="ts">
import { Plus, BookHeart, ArrowUp, ArrowDown, ImagePlus } from 'lucide-vue-next'
import { storySchema } from '#shared/schemas/content'
import type { LoveStoryDto } from '#shared/types/invitation'

definePageMeta({ permission: 'story.view' })

const { invitation, canEdit } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const base = computed(() => `/api/invitations/${invitation.value.id}/stories`)
const { data: stories, refresh } = await useFetch<LoveStoryDto[]>(base, { default: () => [] })
const writable = computed(() => canEdit.value)

const open = ref(false)
const editingId = ref<string | null>(null)
const form = reactive({ title: '', description: '', date: '' })
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openDialog(s?: LoveStoryDto) {
  editingId.value = s?.id ?? null
  Object.assign(form, { title: s?.title ?? '', description: s?.description ?? '', date: s?.date ?? '' })
  errors.value = {}
  open.value = true
}
async function save() {
  errors.value = {}
  const parsed = storySchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(editingId.value ? `${base.value}/${editingId.value}` : base.value, { method: editingId.value ? 'PATCH' : 'POST', body: form })
    open.value = false
    toast.show('Cerita disimpan.')
    await refresh()
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}
async function act(fn: () => Promise<unknown>, ok?: string) {
  try { await fn(); await refresh(); if (ok) toast.show(ok) } catch (e) { toast.show(apiError(e).message) }
}
async function remove(s: LoveStoryDto) {
  if (!(await confirm({ title: `Hapus "${s.title}"?`, confirmLabel: 'Hapus', danger: true }))) return
  await act(() => $fetch(`${base.value}/${s.id}`, { method: 'DELETE' }), 'Cerita dihapus.')
}
function move(i: number, d: -1 | 1) {
  const ids = stories.value.map((s) => s.id); const t = i + d
  if (t < 0 || t >= ids.length) return
    ;[ids[i], ids[t]] = [ids[t]!, ids[i]!]
  return act(() => $fetch(`${base.value}/reorder`, { method: 'PUT', body: { ids } }))
}

// Foto cerita
const fileInput = ref<HTMLInputElement | null>(null)
const uploadingId = ref<string | null>(null)
let targetId = ''
function pickImage(s: LoveStoryDto) { targetId = s.id; fileInput.value?.click() }
async function onFile(files: FileList | null) {
  const file = files?.[0]
  if (fileInput.value) fileInput.value.value = ''
  if (!file) return
  const problem = checkImageFile(file)
  if (problem) { toast.show(problem); return }
  uploadingId.value = targetId
  await act(() => $fetch(`${base.value}/${targetId}/image`, { method: 'PUT', body: imageForm(file) }), 'Foto ditambahkan.')
  uploadingId.value = null
}
const removeImage = (s: LoveStoryDto) => act(() => $fetch(`${base.value}/${s.id}/image`, { method: 'DELETE' }), 'Foto dihapus.')
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="page-lead !mt-0">Perjalanan cinta Anda, dari pertemuan pertama hingga hari pernikahan.</p>
      <button v-if="writable && can('story.create')" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah cerita
      </button>
    </div>
    <input ref="fileInput" class="sr-only" type="file" :accept="ACCEPTED_IMAGE_TYPES" aria-label="Pilih foto cerita"
      @change="onFile(($event.target as HTMLInputElement).files)">

    <UiEmptyState v-if="!stories.length" class="mt-6" title="Belum ada cerita"
      text="Contoh: Pertama Bertemu, Kencan Pertama, Lamaran." :icon="BookHeart" />
    <ol v-else class="mt-6 grid gap-4">
      <li v-for="(s, i) in stories" :key="s.id" class="card card-pad grid gap-4 sm:grid-cols-[160px_minmax(0,1fr)]">
        <div class="aspect-[4/3] overflow-hidden rounded-xl bg-sand-2">
          <img v-if="s.imageUrl" :src="s.imageUrl" :alt="s.title" loading="lazy" class="size-full object-cover">
          <span v-else class="grid size-full place-items-center text-muted">
            <BookHeart class="icon text-3xl" aria-hidden="true" />
          </span>
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h2 class="text-lg font-extrabold">{{ s.title }}</h2>
              <p v-if="s.date" class="text-sm font-semibold text-muted">{{ formatDateId(s.date) }}</p>
            </div>
            <div v-if="writable" class="flex items-center gap-1">
              <button class="icon-btn-plain !size-8" :disabled="i === 0" aria-label="Naikkan" @click="move(i, -1)">
                <ArrowUp class="icon" aria-hidden="true" />
              </button>
              <button class="icon-btn-plain !size-8" :disabled="i === stories.length - 1" aria-label="Turunkan"
                @click="move(i, 1)">
                <ArrowDown class="icon" aria-hidden="true" />
              </button>
            </div>
          </div>
          <p class="mt-2 whitespace-pre-line text-sm">{{ s.description }}</p>
          <div v-if="writable" class="mt-3 flex flex-wrap gap-2">
            <button v-if="can('story.update')" class="btn btn-ghost btn-xs" @click="openDialog(s)">Ubah</button>
            <button v-if="can('story.update')" class="btn btn-ghost btn-xs" :disabled="uploadingId === s.id"
              @click="pickImage(s)">
              <ImagePlus class="icon" aria-hidden="true" /> {{ s.imageUrl ? 'Ganti foto' : 'Tambah foto' }}
            </button>
            <button v-if="s.imageUrl && can('story.update')" class="btn btn-ghost btn-xs" @click="removeImage(s)">Hapus
              foto</button>
            <button v-if="can('story.delete')" class="btn btn-danger btn-xs" @click="remove(s)">Hapus</button>
          </div>
        </div>
      </li>
    </ol>

    <UiDialog v-model="open" :title="editingId ? 'Ubah cerita' : 'Tambah cerita'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Judul" for="st-title" :error="errors.title"><input id="st-title" v-model="form.title"
            class="input" maxlength="100" :aria-invalid="errors.title ? true : undefined"></FormsFormField>
        <FormsFormField label="Tanggal" for="st-date" :error="errors.date" hint="Opsional."><input id="st-date"
            v-model="form.date" class="input" type="date"></FormsFormField>
        <FormsFormField label="Cerita" for="st-desc" :error="errors.description"><textarea id="st-desc"
            v-model="form.description" class="input textarea" maxlength="1000"
            :aria-invalid="errors.description ? true : undefined" /></FormsFormField>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="open = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Simpan</button></div>
      </form>
    </UiDialog>
  </div>
</template>
