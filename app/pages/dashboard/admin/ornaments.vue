<script setup lang="ts">
import { Plus, Flower2, Upload, Trash2, RefreshCw } from 'lucide-vue-next'
import { ornamentCreateSchema, ornamentUpdateSchema } from '#shared/ornaments/schema'
import { CATEGORY_LABEL, ORNAMENT_CATEGORIES, ORNAMENT_LIST, type CustomOrnamentDef } from '#shared/ornaments/library'

interface Row { id: string; isActive: boolean; def: CustomOrnamentDef; usage: string[] }

definePageMeta({ layout: 'dashboard', permission: 'ornament.view' })
useHead({ title: 'Ornamen' })

const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const { data: rows, refresh } = await useFetch<Row[]>('/api/admin/ornaments', { default: () => [] })
const customMap = computed(() => Object.fromEntries(rows.value.map((r) => [r.def.key, r.def])))

const isSvgFile = (f: File) => f.type === 'image/svg+xml' || /\.svg$/i.test(f.name)
/** Validasi cepat di client (UX saja — server memvalidasi isi berkas sebenarnya). */
function checkFile(f: File): string | null {
  if (isSvgFile(f)) return f.size > 300_000 ? 'SVG maksimal 300 KB.' : null
  return checkImageFile(f)
}

// ---- tambah
const open = ref(false)
const file = ref<File | null>(null)
const fileInput = ref<HTMLInputElement | null>(null)
const form = reactive({ name: '', category: 'floral', key: '', recolorable: true })
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openCreate() { Object.assign(form, { name: '', category: 'floral', key: '', recolorable: true }); file.value = null; errors.value = {}; open.value = true }
function onPick(files: FileList | null) {
  const f = files?.[0]; if (!f) return
  const problem = checkFile(f)
  if (problem) { toast.show(problem, 5000); return }
  file.value = f
  if (!form.name) form.name = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 60)
}
watch(() => form.name, (n) => { if (!form.key || form.key === slugify(n.slice(0, -1))) form.key = slugify(n).slice(0, 36) })

async function create() {
  errors.value = {}
  if (!file.value) { errors.value = { file: 'Pilih berkas ornamen.' }; return }
  const parsed = ornamentCreateSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    const fd = imageForm(file.value, { name: form.name, category: form.category, key: form.key, recolorable: String(form.recolorable) })
    await $fetch('/api/admin/ornaments', { method: 'POST', body: fd })
    open.value = false; toast.show('Ornamen ditambahkan.'); await refresh()
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}

// ---- ubah metadata
const editOpen = ref(false)
const editing = ref<Row | null>(null)
const eform = reactive({ name: '', category: 'floral', isActive: true })
function openEdit(r: Row) { editing.value = r; Object.assign(eform, { name: r.def.name, category: r.def.category, isActive: r.isActive }); errors.value = {}; editOpen.value = true }
async function saveEdit() {
  errors.value = {}
  const parsed = ornamentUpdateSchema.safeParse(eform)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try { await $fetch(`/api/admin/ornaments/${editing.value!.id}`, { method: 'PATCH', body: parsed.data }); editOpen.value = false; toast.show('Ornamen diperbarui.'); await refresh() }
  catch (e) { const a = apiError(e); errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message } } finally { saving.value = false }
}

// ---- ganti berkas / hapus
const replaceInput = ref<HTMLInputElement | null>(null)
let replaceTarget: Row | null = null
function pickReplace(r: Row) { replaceTarget = r; replaceInput.value?.click() }
async function onReplace(files: FileList | null) {
  const f = files?.[0]; if (replaceInput.value) replaceInput.value.value = ''
  if (!f || !replaceTarget) return
  const problem = checkFile(f); if (problem) { toast.show(problem, 5000); return }
  try {
    const recolor = replaceTarget.def.kind === 'svg' ? replaceTarget.def.recolorable : true
    await $fetch(`/api/admin/ornaments/${replaceTarget.id}/file`, { method: 'PUT', body: imageForm(f, { recolorable: String(recolor) }) })
    toast.show('Berkas diganti. Simpan ulang template/publikasikan ulang undangan agar perubahan tayang.', 6000); await refresh()
  } catch (e) { toast.show(apiError(e).message, 6000) }
}
async function remove(r: Row) {
  if (!(await confirm({ title: `Hapus ornamen "${r.def.name}"?`, description: 'Berkas ornamen dihapus permanen.', confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`/api/admin/ornaments/${r.id}`, { method: 'DELETE' }); toast.show('Ornamen dihapus.'); await refresh() }
  catch (e) { toast.show(apiError(e).message, 7000) }
}
const tint = { color: '#7a5a3a' }
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Administrasi Sistem</p>
        <h1 class="page-title">Ornamen</h1>
        <p class="page-lead">Pustaka ornamen untuk builder template. Tambahkan ornamen sendiri dalam bentuk SVG atau
          PNG/WebP transparan.</p>
      </div>
      <button v-if="can('ornament.create')" class="btn btn-primary btn-sm" @click="openCreate">
        <Plus class="icon" aria-hidden="true" /> Tambah ornamen
      </button>
    </div>
    <input ref="replaceInput" class="sr-only" type="file" accept=".svg,image/svg+xml,image/png,image/webp,image/jpeg"
      aria-label="Pilih berkas pengganti" @change="onReplace(($event.target as HTMLInputElement).files)">

    <h2 class="section-label">Ornamen kustom ({{ rows.length }})</h2>
    <UiEmptyState v-if="!rows.length" title="Belum ada ornamen kustom"
      text="Unggah SVG (bisa diwarnai mengikuti tema) atau PNG/WebP transparan. Ornamen langsung tersedia di builder."
      :icon="Flower2" />
    <ul v-else class="grid grid-cols-[repeat(auto-fill,minmax(220px,1fr))] gap-4">
      <li v-for="r in rows" :key="r.id" class="card overflow-hidden" :class="!r.isActive && 'opacity-70'">
        <div class="grid h-36 place-items-center bg-sand-2 p-4"
          :style="r.def.kind === 'svg' && r.def.recolorable ? tint : undefined">
          <div class="w-full max-w-[150px]">
            <InvitationOrnamentArt :id="r.def.key" :custom="customMap" />
          </div>
        </div>
        <div class="grid gap-2 p-4">
          <div><strong class="block">{{ r.def.name }}</strong><code class="text-xs">{{ r.def.key }}</code></div>
          <div class="flex flex-wrap gap-1.5">
            <span class="badge">{{ CATEGORY_LABEL[r.def.category] }}</span>
            <span class="badge badge-ink">{{ r.def.kind === 'svg' ? 'SVG' : 'Gambar' }}</span>
            <span v-if="r.def.kind === 'svg'" class="badge" :class="r.def.recolorable ? 'badge-success' : ''">{{
              r.def.recolorable ? 'Ikut warna tema' : 'Warna asli' }}</span>
            <span v-if="!r.isActive" class="badge badge-danger">Nonaktif</span>
          </div>
          <p class="text-xs text-muted">{{ r.usage.length ? `Dipakai di ${[...new Set(r.usage)].join(', ')}` : `Belum
            dipakai` }}</p>
          <div class="flex flex-wrap gap-1.5">
            <button v-if="can('ornament.update')" class="btn btn-ghost btn-xs" @click="openEdit(r)">Ubah</button>
            <button v-if="can('ornament.update')" class="btn btn-ghost btn-xs" title="Ganti berkas"
              @click="pickReplace(r)">
              <RefreshCw class="icon" aria-hidden="true" /> Berkas
            </button>
            <button v-if="can('ornament.delete')" class="icon-btn-plain !size-[34px] hover:!text-danger"
              :aria-label="`Hapus ${r.def.name}`" @click="remove(r)">
              <Trash2 class="icon" aria-hidden="true" />
            </button>
          </div>
        </div>
      </li>
    </ul>

    <h2 class="section-label">Ornamen bawaan ({{ ORNAMENT_LIST.length }})</h2>
    <p class="page-lead mb-4 !mt-0">Bawaan aplikasi, selalu tersedia dan tidak dapat diubah.</p>
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-3">
      <li v-for="o in ORNAMENT_LIST" :key="o.id" class="card p-3 text-center">
        <div class="grid h-20 place-items-center rounded-lg bg-sand-2 p-2" :style="tint">
          <div class="w-full max-w-[100px]">
            <InvitationOrnamentArt :id="o.id" />
          </div>
        </div>
        <strong class="mt-2 block text-sm">{{ o.name }}</strong><span class="badge mt-1">{{ CATEGORY_LABEL[o.category]
          }}</span>
      </li>
    </ul>

    <UiDialog v-model="open" title="Tambah ornamen">
      <form class="grid gap-4" novalidate @submit.prevent="create">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <div class="field">
          <span class="label">Berkas ornamen</span>
          <input ref="fileInput" class="sr-only" type="file" accept=".svg,image/svg+xml,image/png,image/webp,image/jpeg"
            aria-label="Pilih berkas ornamen" @change="onPick(($event.target as HTMLInputElement).files)">
          <div class="flex flex-wrap items-center gap-3"><button type="button" class="btn btn-ghost btn-xs"
              @click="fileInput?.click()">
              <Upload class="icon" aria-hidden="true" /> {{ file ? 'Ganti berkas' : 'Pilih berkas' }}
            </button><span v-if="file" class="text-sm">{{ file.name }}</span></div>
          <p v-if="errors.file" class="field-error" role="alert">{{ errors.file }}</p>
          <p class="hint">SVG (maks 300 KB): bentuk dasar dengan warna solid. Gradasi, teks, gambar tertanam, dan skrip
            tidak didukung dan akan ditolak. PNG/WebP/JPG (maks 10 MB): gunakan latar transparan.</p>
        </div>
        <FormsFormField label="Nama" for="o-name" :error="errors.name"><input id="o-name" v-model="form.name"
            class="input" maxlength="60" :aria-invalid="errors.name ? true : undefined"></FormsFormField>
        <FormsFormField label="Kategori" for="o-cat"><select id="o-cat" v-model="form.category" class="input">
            <option v-for="c in ORNAMENT_CATEGORIES" :key="c" :value="c">{{ CATEGORY_LABEL[c] }}</option>
          </select></FormsFormField>
        <FormsFormField label="Key" for="o-key" :error="errors.key"
          hint="Pengenal unik di desain template. Tidak bisa diubah setelah dibuat."><input id="o-key"
            v-model="form.key" class="input" maxlength="41" :aria-invalid="errors.key ? true : undefined">
        </FormsFormField>
        <label v-if="!file || isSvgFile(file)" class="check"><input v-model="form.recolorable" type="checkbox">
          Ikut warna tema (SVG satu warna). Matikan untuk mempertahankan warna asli.</label>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="open = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving"><span v-if="saving" class="spinner" aria-hidden="true" />Tambahkan</button></div>
      </form>
    </UiDialog>

    <UiDialog v-model="editOpen" title="Ubah ornamen">
      <form class="grid gap-4" novalidate @submit.prevent="saveEdit">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama" for="e-name" :error="errors.name"><input id="e-name" v-model="eform.name"
            class="input" maxlength="60"></FormsFormField>
        <FormsFormField label="Kategori" for="e-cat"><select id="e-cat" v-model="eform.category" class="input">
            <option v-for="c in ORNAMENT_CATEGORIES" :key="c" :value="c">{{ CATEGORY_LABEL[c] }}</option>
          </select></FormsFormField>
        <label class="check"><input v-model="eform.isActive" type="checkbox"> Tersedia di picker builder</label>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="editOpen = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Simpan</button></div>
      </form>
    </UiDialog>
  </div>
</template>
