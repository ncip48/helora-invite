<script setup lang="ts">
import { ImagePlus, Images, Star, ArrowLeft, ArrowRight, Trash2, Pencil } from 'lucide-vue-next'
import { GALLERY_LIMIT } from '#shared/schemas/content'
import type { GalleryImageDto } from '#shared/types/invitation'

definePageMeta({ permission: 'gallery.view' })

const { invitation, refresh, canEdit } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const base = computed(() => `/api/invitations/${invitation.value.id}/gallery`)
const { data: images, refresh: refreshImages } = await useFetch<GalleryImageDto[]>(base, { default: () => [] })

const input = ref<HTMLInputElement | null>(null)
const progress = ref<{ done: number; total: number } | null>(null)
const writable = computed(() => canEdit.value)
const room = computed(() => GALLERY_LIMIT - images.value.length)

async function upload(files: FileList | null) {
  if (!files?.length) return
  const list = [...files].slice(0, room.value)
  if (files.length > list.length) toast.show(`Hanya ${list.length} foto yang diunggah (batas ${GALLERY_LIMIT}).`)
  progress.value = { done: 0, total: list.length }
  const failures: string[] = []
  for (const file of list) {
    const problem = checkImageFile(file)
    if (problem) failures.push(problem)
    else {
      try { await $fetch(base.value, { method: 'POST', body: imageForm(file) }) }
      catch (e) { failures.push(`${file.name}: ${apiError(e).message}`) }
    }
    progress.value.done++
  }
  progress.value = null
  if (input.value) input.value.value = ''
  await Promise.all([refreshImages(), refresh()])
  toast.show(failures.length ? failures[0]! : 'Foto berhasil diunggah.', failures.length ? 6000 : 2600)
}

async function act(fn: () => Promise<unknown>, ok?: string) {
  try { await fn(); await Promise.all([refreshImages(), refresh()]); if (ok) toast.show(ok) }
  catch (e) { toast.show(apiError(e).message) }
}
const setCover = (i: GalleryImageDto) => act(() => $fetch(`${base.value}/${i.id}/cover`, { method: 'POST' }), 'Foto sampul diperbarui.')
async function remove(i: GalleryImageDto) {
  if (!(await confirm({ title: 'Hapus foto ini?', confirmLabel: 'Hapus', danger: true }))) return
  await act(() => $fetch(`${base.value}/${i.id}`, { method: 'DELETE' }), 'Foto dihapus.')
}
function move(index: number, delta: -1 | 1) {
  const ids = images.value.map((i) => i.id)
  const t = index + delta
  if (t < 0 || t >= ids.length) return
    ;[ids[index], ids[t]] = [ids[t]!, ids[index]!]
  return act(() => $fetch(`${base.value}/reorder`, { method: 'PUT', body: { ids } }))
}

// Alt text
const altOpen = ref(false)
const altTarget = ref<GalleryImageDto | null>(null)
const altText = ref('')
function openAlt(i: GalleryImageDto) { altTarget.value = i; altText.value = i.altText ?? ''; altOpen.value = true }
async function saveAlt() {
  await act(() => $fetch(`${base.value}/${altTarget.value!.id}`, { method: 'PATCH', body: { altText: altText.value } }), 'Teks alternatif disimpan.')
  altOpen.value = false
}
const preview = ref<GalleryImageDto | null>(null)
const previewOpen = computed({ get: () => !!preview.value, set: (v) => { if (!v) preview.value = null } })
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
      <p class="page-lead !mt-0">Foto prewedding untuk undangan. JPG, PNG, atau WebP, maksimal 10 MB per foto. {{
        images.length }}/{{ GALLERY_LIMIT }} foto.</p>
      <template v-if="writable && can('gallery.upload')">
        <input ref="input" class="sr-only" type="file" multiple :accept="ACCEPTED_IMAGE_TYPES" aria-label="Pilih foto"
          @change="upload(($event.target as HTMLInputElement).files)">
        <button class="btn btn-primary btn-sm" :disabled="!!progress || room <= 0" @click="input?.click()">
          <span v-if="progress" class="spinner" aria-hidden="true" />
          <ImagePlus v-else class="icon" aria-hidden="true" />
          {{ progress ? `Mengunggah ${progress.done + 1}/${progress.total}…` : 'Unggah foto' }}
        </button>
      </template>
    </div>

    <UiEmptyState v-if="!images.length" class="mt-6" title="Belum ada foto"
      text="Foto pertama yang diunggah otomatis menjadi foto sampul." :icon="Images" />
    <ul v-else class="mt-6 grid grid-cols-[repeat(auto-fill,minmax(210px,1fr))] gap-4">
      <li v-for="(img, i) in images" :key="img.id" class="card overflow-hidden">
        <button class="relative block aspect-[4/3] w-full overflow-hidden bg-sand-2" :aria-label="`Lihat foto ${i + 1}`"
          @click="preview = img">
          <img :src="img.url" :alt="img.altText ?? ''" :width="img.width ?? undefined" :height="img.height ?? undefined"
            loading="lazy" class="size-full object-cover">
          <span v-if="img.isCover" class="badge badge-accent absolute left-2 top-2">
            <Star class="icon" aria-hidden="true" /> Sampul
          </span>
        </button>
        <div v-if="writable" class="flex items-center justify-between gap-1 p-2">
          <span class="flex">
            <button class="icon-btn-plain !size-8" :disabled="i === 0" aria-label="Geser ke kiri" @click="move(i, -1)">
              <ArrowLeft class="icon" aria-hidden="true" />
            </button>
            <button class="icon-btn-plain !size-8" :disabled="i === images.length - 1" aria-label="Geser ke kanan"
              @click="move(i, 1)">
              <ArrowRight class="icon" aria-hidden="true" />
            </button>
          </span>
          <span class="flex">
            <button v-if="can('gallery.update') && !img.isCover" class="icon-btn-plain !size-8"
              aria-label="Jadikan sampul" title="Jadikan sampul" @click="setCover(img)">
              <Star class="icon" aria-hidden="true" />
            </button>
            <button v-if="can('gallery.update')" class="icon-btn-plain !size-8" aria-label="Ubah teks alternatif"
              title="Teks alternatif" @click="openAlt(img)">
              <Pencil class="icon" aria-hidden="true" />
            </button>
            <button v-if="can('gallery.delete')" class="icon-btn-plain !size-8 hover:!text-danger"
              aria-label="Hapus foto" @click="remove(img)">
              <Trash2 class="icon" aria-hidden="true" />
            </button>
          </span>
        </div>
      </li>
    </ul>

    <UiDialog v-model="altOpen" title="Teks alternatif"
      description="Deskripsi singkat foto untuk pembaca layar dan saat gambar gagal dimuat.">
      <form class="grid gap-4" @submit.prevent="saveAlt">
        <FormsFormField label="Deskripsi foto" for="alt"><input id="alt" v-model="altText" class="input" maxlength="200"
            placeholder="Andika dan Sarah di taman"></FormsFormField>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="altOpen = false">Batal</button><button type="submit" class="btn btn-primary btn-sm">Simpan</button>
        </div>
      </form>
    </UiDialog>
    <UiDialog v-model="previewOpen" title="Pratinjau foto">
      <img v-if="preview" :src="preview.url" :alt="preview.altText ?? ''"
        class="max-h-[70vh] w-full rounded-xl object-contain">
    </UiDialog>
  </div>
</template>
