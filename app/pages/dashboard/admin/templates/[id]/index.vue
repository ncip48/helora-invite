<script setup lang="ts">
import { ChevronLeft } from 'lucide-vue-next'
import { updateTemplateSchema } from '#shared/schemas/template'
import { FONT_BODY, FONT_HEADING, RENDERERS, SECTION_IDS, SECTION_LABEL, type RenderConfig, type TemplateConfig } from '#shared/templates/registry'
import { buildPreviewData } from '#shared/templates/preview-data'

interface Detail { id: string; key: string; renderer: string; name: string; description: string | null; status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'; isActive: boolean; categoryId: string | null; thumbnailUrl: string | null; config: RenderConfig; invitationCount: number }

definePageMeta({ layout: 'dashboard', permission: 'template.update' })
const route = useRoute()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const base = `/api/admin/templates/${route.params.id}`

const { data: tpl, refresh } = await useFetch<Detail>(base)
if (!tpl.value) throw createError({ statusCode: 404, statusMessage: 'Template tidak ditemukan.', fatal: true })
const { data: categories } = await useFetch<{ id: string; name: string }[]>('/api/admin/template-categories', { default: () => [] })
useHead({ title: () => tpl.value?.name ?? 'Template' })

const renderer = computed(() => RENDERERS[tpl.value!.renderer as keyof typeof RENDERERS])
const make = () => ({ name: tpl.value!.name, description: tpl.value!.description ?? '', categoryId: tpl.value!.categoryId ?? '', isActive: tpl.value!.isActive, config: (({ assets: _a, ...rest }) => JSON.parse(JSON.stringify(rest)) as TemplateConfig)(tpl.value!.config) })
const form = reactive(make())
const initial = ref(JSON.stringify(form))
const dirty = computed(() => JSON.stringify(form) !== initial.value)
useDirtyGuard(dirty)

const errors = ref<Record<string, string>>({})
const saving = ref(false)
const previewData = buildPreviewData()
const PALETTE = [['primary', 'Utama'], ['accent', 'Aksen'], ['background', 'Latar'], ['surface', 'Kartu'], ['text', 'Teks'], ['muted', 'Teks redup']] as const

async function save() {
  errors.value = {}
  const parsed = updateTemplateSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); toast.show('Periksa kembali isian Anda.'); return }
  saving.value = true
  try {
    await $fetch(base as string, { method: 'PATCH', body: parsed.data })
    initial.value = JSON.stringify(form)
    await refresh()
    toast.show('Template disimpan.')
  } catch (e) { toast.show(apiError(e).message) } finally { saving.value = false }
}

async function setStatus(status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED') {
  if (status === 'ARCHIVED' && !(await confirm({ title: 'Arsipkan template?', description: 'Template tidak bisa dipilih untuk undangan baru. Undangan yang sudah memakainya tetap berjalan.', confirmLabel: 'Arsipkan', danger: true }))) return
  try { await $fetch(`${base}/status`, { method: 'POST', body: { status } }); await refresh(); toast.show('Status diperbarui.') }
  catch (e) { toast.show(apiError(e).message) }
}
async function remove() {
  if (!(await confirm({ title: `Hapus ${tpl.value!.name}?`, description: 'Template dihapus permanen.', confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(base as string, { method: 'DELETE' }); toast.show('Template dihapus.'); initial.value = JSON.stringify(form); await navigateTo('/dashboard/admin/templates') }
  catch (e) { toast.show(apiError(e).message, 5000) }
}

const fileInput = ref<HTMLInputElement | null>(null)
async function onThumb(files: FileList | null) {
  const file = files?.[0]; if (fileInput.value) fileInput.value.value = ''
  if (!file) return
  const problem = checkImageFile(file); if (problem) { toast.show(problem); return }
  try { await $fetch(`${base}/thumbnail`, { method: 'PUT', body: imageForm(file) }); await refresh(); toast.show('Thumbnail diperbarui.') } catch (e) { toast.show(apiError(e).message) }
}
async function removeThumb() { try { await $fetch(`${base}/thumbnail`, { method: 'DELETE' }); await refresh() } catch (e) { toast.show(apiError(e).message) } }
</script>

<template>
  <div v-if="tpl" class="content content-wide">
    <NuxtLink to="/dashboard/admin/templates" class="crumb">
      <ChevronLeft class="icon" aria-hidden="true" /> Templates
    </NuxtLink>
    <div class="page-head">
      <div>
        <h1 class="page-title">{{ tpl.name }}</h1>
        <p class="page-lead flex flex-wrap items-center gap-2"><code>{{ tpl.key }}</code> · {{ renderer?.name }} ·
          dipakai {{ tpl.invitationCount }} undangan
          <span class="badge"
            :class="{ 'badge-success': tpl.status === 'PUBLISHED', 'badge-danger': tpl.status === 'ARCHIVED' }">{{
              tpl.status === 'PUBLISHED' ? 'Tayang' : tpl.status === 'ARCHIVED' ? 'Arsip' : 'Draft' }}</span>
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span v-if="dirty" class="badge badge-accent">Belum disimpan</span>
        <button v-if="tpl.status !== 'PUBLISHED' && can('template.publish')" class="btn btn-dark btn-sm"
          :disabled="dirty" :title="dirty ? 'Simpan perubahan dulu' : undefined"
          @click="setStatus('PUBLISHED')">Publish</button>
        <button v-if="tpl.status === 'PUBLISHED' && can('template.update')" class="btn btn-ghost"
          @click="setStatus('DRAFT')">Jadikan draft</button>
        <button v-if="tpl.status !== 'ARCHIVED' && can('template.archive')" class="btn btn-ghost"
          @click="setStatus('ARCHIVED')">Arsipkan</button>
        <button v-if="can('template.update')" class="btn btn-primary btn-sm" :disabled="saving || !dirty"
          @click="save">Simpan</button>
      </div>
    </div>

    <AdminTemplateTabs :id="String(route.params.id)" />
    <div class="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
      <div class="grid gap-6">
        <section class="card card-pad grid gap-4" aria-labelledby="g-h">
          <h2 id="g-h" class="text-lg font-extrabold">Informasi</h2>
          <FormsFormField label="Nama" for="f-name" :error="errors.name"><input id="f-name" v-model="form.name"
              class="input"></FormsFormField>
          <FormsFormField label="Deskripsi" for="f-desc" :error="errors.description"><textarea id="f-desc"
              v-model="form.description" class="input textarea" maxlength="300" /></FormsFormField>
          <FormsFormField label="Kategori" for="f-cat"><select id="f-cat" v-model="form.categoryId" class="input">
              <option value="">Tanpa kategori</option>
              <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
            </select></FormsFormField>
          <label class="check"><input v-model="form.isActive" type="checkbox"> Tersedia untuk dipilih pengguna
            <span class="tpl-muted text-muted">(hanya jika berstatus Tayang)</span></label>
          <div class="flex items-center gap-4">
            <img v-if="tpl.thumbnailUrl" :src="tpl.thumbnailUrl" alt="Thumbnail template"
              class="size-20 rounded-xl object-cover">
            <span v-else class="grid size-20 place-items-center rounded-xl bg-sand-2 text-xs text-muted">Tanpa
              thumbnail</span>
            <span class="flex flex-wrap gap-2">
              <input ref="fileInput" class="sr-only" type="file" :accept="ACCEPTED_IMAGE_TYPES"
                aria-label="Pilih thumbnail" @change="onThumb(($event.target as HTMLInputElement).files)">
              <button type="button" class="btn btn-ghost btn-xs" @click="fileInput?.click()">{{ tpl.thumbnailUrl ?
                'Ganti' : 'Unggah' }} thumbnail</button>
              <button v-if="tpl.thumbnailUrl" type="button" class="btn btn-ghost btn-xs"
                @click="removeThumb">Hapus</button>
            </span>
          </div>
        </section>

        <section class="card card-pad grid gap-4" aria-labelledby="d-h">
          <h2 id="d-h" class="text-lg font-extrabold">Tampilan</h2>
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <FormsFormField v-for="[k, label] in PALETTE" :key="k" :label="label" :for="`c-${k}`"
              :error="errors[`config.palette.${k}`] ?? errors.config">
              <div class="flex items-center gap-2">
                <input :id="`c-${k}`" v-model="form.config.palette[k]" type="color"
                  class="size-12 shrink-0 cursor-pointer rounded-lg border-[1.5px] border-line bg-card p-1"
                  :aria-label="`Warna ${label}`">
                <input v-model="form.config.palette[k]" class="input !h-12 font-mono text-sm uppercase" maxlength="7"
                  :aria-label="`Kode warna ${label}`">
              </div>
            </FormsFormField>
          </div>
          <div class="grid gap-4 sm:grid-cols-2">
            <FormsFormField label="Font judul" for="f-fh"><select id="f-fh" v-model="form.config.fontHeading"
                class="input">
                <option v-for="(f, k) in FONT_HEADING" :key="k" :value="k">{{ f.label }}</option>
              </select></FormsFormField>
            <FormsFormField label="Font isi" for="f-fb"><select id="f-fb" v-model="form.config.fontBody" class="input">
                <option v-for="(f, k) in FONT_BODY" :key="k" :value="k">{{ f.label }}</option>
              </select></FormsFormField>
          </div>
          <fieldset class="field">
            <legend class="label mb-2">Bagian yang ditampilkan</legend>
            <div class="check-grid">
              <label v-for="s in SECTION_IDS" :key="s" class="check"><input v-model="form.config.sections[s]"
                  type="checkbox" :disabled="!renderer?.supportedSections.includes(s)"> {{ SECTION_LABEL[s] }}</label>
            </div>
            <p class="hint">Cover, mempelai, acara, dan penutup selalu tampil.</p>
          </fieldset>
        </section>

        <div v-if="can('template.delete')"><button class="btn btn-danger btn-sm" @click="remove">Hapus template</button>
        </div>
      </div>

      <section aria-labelledby="pv-h" class="xl:sticky xl:top-[calc(var(--topbar-h)+24px)]">
        <h2 id="pv-h" class="mb-3 text-lg font-extrabold">Pratinjau langsung</h2>
        <InvitationPreviewFrame>
          <InvitationRenderer :renderer="tpl.renderer"
            :config="{ ...form.config, assets: tpl.config.assets, customOrnaments: tpl.config.customOrnaments }"
            :data="previewData" preview />
        </InvitationPreviewFrame>
      </section>
    </div>
  </div>
</template>
