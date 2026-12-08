<script setup lang="ts">
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Plus, Trash2, ChevronLeft } from 'lucide-vue-next'
import { updateTemplateSchema } from '#shared/schemas/template'
import {
  BLOCK_META, MAX_ORNAMENTS_PER_BLOCK, ORNAMENT_ANIMATIONS, ORNAMENT_COLORS, ORNAMENT_SIZES, RENDERERS, SLOT_IDS, SLOT_LABEL,
  type DesignBlock, type OrnamentPlacement, type OrnamentSize, type OrderableBlock, type RenderConfig, type TemplateConfig
} from '#shared/templates/registry'
import { CATEGORY_LABEL, ORNAMENT_LIST, resolveOrnament, type CustomOrnamentDef, type OrnamentCategory } from '#shared/ornaments/library'
import { buildPreviewData } from '#shared/templates/preview-data'
import { moveItem } from '#shared/utils/reorder'
import InvitationRenderer from '~/components/invitation/InvitationRenderer.vue'
import InvitationPreviewFrame from '~/components/invitation/InvitationPreviewFrame.vue'

interface Detail { id: string; renderer: string; name: string; description: string | null; isActive: boolean; categoryId: string | null; status: string; config: RenderConfig }

definePageMeta({ layout: 'dashboard', permission: 'template.update' })
const route = useRoute()
const toast = useToast()
const { confirm } = useConfirm()
const base = `/api/admin/templates/${route.params.id}`

const { data: tpl } = await useFetch<Detail>(base)
const { data: customRows } = await useFetch<{ id: string; isActive: boolean; def: CustomOrnamentDef }[]>('/api/admin/ornaments', { default: () => [] })
if (!tpl.value) throw createError({ statusCode: 404, statusMessage: 'Template tidak ditemukan.', fatal: true })
useHead({ title: () => `Builder · ${tpl.value?.name ?? 'Template'}` })

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v))
const cfg = reactive<TemplateConfig>((({ assets: _a, ...rest }) => clone(rest))(tpl.value.config))
const assetUrls = reactive<Record<string, string>>({ ...(tpl.value.config.assets ?? {}) })
const initial = ref(JSON.stringify(cfg))
const dirty = computed(() => JSON.stringify(cfg) !== initial.value)
useDirtyGuard(dirty)
const customMap = computed<Record<string, CustomOrnamentDef>>(() => ({ ...(tpl.value?.config.customOrnaments ?? {}), ...Object.fromEntries(customRows.value.map((r) => [r.def.key, r.def])) }))
const previewConfig = computed<RenderConfig>(() => ({ ...cfg, assets: assetUrls, customOrnaments: customMap.value }))
const previewData = buildPreviewData()
const renderer = computed(() => RENDERERS[tpl.value!.renderer as keyof typeof RENDERERS])

// ---- daftar blok & urutan
const rows = computed<DesignBlock[]>(() => ['cover', ...cfg.order, 'closing'])
const sel = ref<DesignBlock>('cover')
const blk = computed(() => cfg.blocks[sel.value])
const isOrderable = (b: DesignBlock): b is OrderableBlock => b !== 'cover' && b !== 'closing'
type Toggleable = keyof TemplateConfig['sections']
const canToggle = (b: DesignBlock) => !BLOCK_META[b].locked
const enabled = (b: DesignBlock) => (canToggle(b) ? cfg.sections[b as Toggleable] : true)
const toggle = (b: DesignBlock, v: boolean) => { cfg.sections[b as Toggleable] = v }

function move(id: OrderableBlock, delta: -1 | 1) {
  const i = cfg.order.indexOf(id)
  cfg.order = moveItem(cfg.order, i, i + delta)
}
const dragId = ref<OrderableBlock | null>(null)
function onDrop(target: OrderableBlock) {
  if (!dragId.value || dragId.value === target) return
  cfg.order = moveItem(cfg.order, cfg.order.indexOf(dragId.value), cfg.order.indexOf(target))
  dragId.value = null
}

// ---- pratinjau: gulir ke blok terpilih
const previewRoot = ref<HTMLElement | null>(null)
function select(b: DesignBlock) {
  sel.value = b
  nextTick(() => {
    const sc = previewRoot.value?.querySelector<HTMLElement>('[data-preview-scroll]')
    const el = sc?.querySelector<HTMLElement>(`[data-block="${b}"]`)
    if (sc && el) sc.scrollTo({ top: Math.max(0, el.offsetTop - 8), behavior: 'smooth' })
  })
}

// ---- latar
const bgKind = ref<string>(blk.value.background.kind)
watch(sel, () => { bgKind.value = blk.value.background.kind })
const colorBg = computed(() => (blk.value.background.kind === 'color' ? blk.value.background : null))
const gradBg = computed(() => (blk.value.background.kind === 'gradient' ? blk.value.background : null))
const imgBg = computed(() => (blk.value.background.kind === 'image' ? blk.value.background : null))
const ANGLES = [{ v: 180, l: 'Atas → bawah' }, { v: 0, l: 'Bawah → atas' }, { v: 90, l: 'Kiri → kanan' }, { v: 135, l: 'Diagonal' }] as const
function setBgKind(k: string) {
  bgKind.value = k
  const b = blk.value
  if (k === 'none') b.background = { kind: 'none' }
  else if (k === 'color') b.background = { kind: 'color', color: cfg.palette.surface }
  else if (k === 'gradient') b.background = { kind: 'gradient', from: cfg.palette.background, to: cfg.palette.surface, angle: 180 }
  // 'image': menunggu unggahan (skema mewajibkan aset)
}
const fileInput = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
async function uploadBg(files: FileList | null) {
  const file = files?.[0]; if (fileInput.value) fileInput.value.value = ''
  if (!file) return
  const problem = checkImageFile(file); if (problem) { toast.show(problem); return }
  uploading.value = true
  try {
    const r = await $fetch<{ key: string; url: string }>(`${base}/assets`, { method: 'POST', body: imageForm(file) })
    assetUrls[r.key] = r.url
    blk.value.background = { kind: 'image', imageKey: r.key, overlay: 30 }
    blk.value.tone = 'light'
    bgKind.value = 'image'
  } catch (e) { toast.show(apiError(e).message) } finally { uploading.value = false }
}

// ---- ornamen
const pickerOpen = ref(false)
const pickerCat = ref<'all' | OrnamentCategory>('all')
const pickable = computed(() => [
  ...ORNAMENT_LIST.map((o) => ({ key: o.id, name: o.name, category: o.category, custom: false })),
  ...customRows.value.filter((r) => r.isActive).map((r) => ({ key: r.def.key, name: r.def.name, category: r.def.category, custom: true }))
])
const pickerList = computed(() => pickable.value.filter((o) => pickerCat.value === 'all' || o.category === pickerCat.value))
const nameOf = (key: string) => resolveOrnament(key, customMap.value)?.name ?? `${key} (tidak ditemukan)`
const tintable = (key: string) => { const r = resolveOrnament(key, customMap.value); return r?.kind === 'svg' && r.recolorable }
const uid = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => (b % 36).toString(36)).join('')
const COLOR_LABEL = { primary: 'Utama', accent: 'Aksen', text: 'Teks', muted: 'Redup', white: 'Putih' } as const
const SIZE_LABEL: Record<OrnamentSize, string> = { sm: 'Kecil', md: 'Sedang', lg: 'Besar' }
const ANIM_LABEL = { none: 'Diam', sway: 'Bergoyang', float: 'Melayang', fade: 'Berkedip lembut' } as const
const colorCss = (c: OrnamentPlacement['color']) => ({ primary: cfg.palette.primary, accent: cfg.palette.accent, text: cfg.palette.text, muted: cfg.palette.muted, white: '#ffffff' })[c]

function addOrnament(id: string) {
  const list = blk.value.ornaments
  if (list.length >= MAX_ORNAMENTS_PER_BLOCK) return
  const used = new Set(list.map((o) => o.slot))
  list.push({ id: uid(), ornament: id, slot: SLOT_IDS.find((s) => !used.has(s)) ?? 'top-left', size: 'md', opacity: 80, color: sel.value === 'cover' ? 'white' : 'accent', flip: false, animation: 'none' })
  pickerOpen.value = false
}
const removeOrnament = (i: number) => { blk.value.ornaments.splice(i, 1) }

// ---- simpan / reset
const saving = ref(false)
async function save() {
  const parsed = updateTemplateSchema.safeParse({ name: tpl.value!.name, description: tpl.value!.description ?? '', categoryId: tpl.value!.categoryId ?? '', isActive: tpl.value!.isActive, config: cfg })
  if (!parsed.success) { toast.show(`Desain tidak valid: ${parsed.error.issues[0]?.message ?? 'periksa isian'}`, 5000); return }
  saving.value = true
  try {
    await $fetch(base as string, { method: 'PATCH', body: parsed.data })
    initial.value = JSON.stringify(cfg)
    toast.show('Desain disimpan. Undangan tayang memakai desain baru setelah dipublikasikan ulang.', 5000)
  } catch (e) { toast.show(apiError(e).message, 5000) } finally { saving.value = false }
}
async function resetDesign() {
  if (!(await confirm({ title: 'Kembalikan desain bawaan?', description: 'Urutan, varian, latar, dan ornamen semua bagian kembali ke bawaan renderer. Palet dan font tidak berubah.', confirmLabel: 'Kembalikan', danger: true }))) return
  const d = clone(renderer.value!.defaultConfig)
  cfg.order = d.order; cfg.blocks = d.blocks; cfg.sections = d.sections
  bgKind.value = blk.value.background.kind
}
</script>

<template>
  <div v-if="tpl" class="content content-wide">
    <NuxtLink to="/dashboard/admin/templates" class="crumb"><ChevronLeft class="icon" aria-hidden="true" /> Templates</NuxtLink>
    <div class="page-head">
      <div>
        <h1 class="page-title">{{ tpl.name }}</h1>
        <p class="page-lead">Susun bagian, pilih tata letak, atur latar, dan tempel ornamen. Pratinjau di kanan langsung berubah.</p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span v-if="dirty" class="badge badge-accent">Belum disimpan</span>
        <button class="btn btn-ghost" @click="resetDesign">Kembalikan bawaan</button>
        <button class="btn btn-primary btn-sm" :disabled="saving || !dirty" @click="save">Simpan desain</button>
      </div>
    </div>
    <AdminTemplateTabs :id="String(route.params.id)" />

    <div class="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,430px)]">
      <div class="grid gap-6">
        <section class="card card-pad" aria-labelledby="bl-h">
          <h2 id="bl-h" class="text-lg font-extrabold">Susunan bagian</h2>
          <p class="page-lead">Seret <GripVertical class="icon inline align-text-bottom" aria-hidden="true" /> atau pakai panah untuk mengubah urutan. Cover selalu di atas; bagikan dan penutup selalu di bawah.</p>
          <ul class="mt-4 grid gap-2">
            <li
              v-for="b in rows" :key="b" class="flex items-center gap-2 rounded-xl border-[1.5px] bg-card px-2 py-1.5 transition-colors"
              :class="[sel === b ? 'border-ink' : 'border-line', dragId && isOrderable(b) && dragId !== b && 'border-dashed']" :draggable="isOrderable(b)"
              @dragstart="isOrderable(b) && (dragId = b)" @dragend="dragId = null" @dragover.prevent @drop.prevent="isOrderable(b) && onDrop(b)"
            >
              <span class="grid size-8 place-items-center text-muted" :class="isOrderable(b) ? 'cursor-grab' : 'opacity-30'" aria-hidden="true"><GripVertical class="icon" /></span>
              <button type="button" class="min-w-0 flex-1 rounded-lg px-1 py-1.5 text-left" :aria-pressed="sel === b" @click="select(b)">
                <strong class="text-sm" :class="!enabled(b) && 'text-muted line-through'">{{ BLOCK_META[b].label }}</strong>
                <span class="ml-2 text-xs text-muted">{{ BLOCK_META[b].variants.find((v) => v.id === cfg.blocks[b].variant)?.label }}<template v-if="cfg.blocks[b].ornaments.length"> · {{ cfg.blocks[b].ornaments.length }} ornamen</template></span>
              </button>
              <label v-if="canToggle(b)" class="check text-xs"><input type="checkbox" :checked="enabled(b)" :aria-label="`Tampilkan ${BLOCK_META[b].label}`" @change="toggle(b, ($event.target as HTMLInputElement).checked)"> Tampil</label>
              <template v-if="isOrderable(b)">
                <button type="button" class="icon-btn-plain !size-8" :disabled="cfg.order.indexOf(b) === 0" :aria-label="`Naikkan ${BLOCK_META[b].label}`" @click="move(b, -1)"><ArrowUp class="icon" aria-hidden="true" /></button>
                <button type="button" class="icon-btn-plain !size-8" :disabled="cfg.order.indexOf(b) === cfg.order.length - 1" :aria-label="`Turunkan ${BLOCK_META[b].label}`" @click="move(b, 1)"><ArrowDown class="icon" aria-hidden="true" /></button>
              </template>
            </li>
          </ul>
        </section>

        <section class="card card-pad grid gap-6" :aria-label="`Pengaturan ${BLOCK_META[sel].label}`">
          <h2 class="text-lg font-extrabold">{{ BLOCK_META[sel].label }}</h2>

          <fieldset v-if="BLOCK_META[sel].variants.length" class="field">
            <legend class="label mb-2">Tata letak</legend>
            <div class="flex flex-wrap gap-2"><button v-for="v in BLOCK_META[sel].variants" :key="v.id" type="button" class="filter" :aria-pressed="blk.variant === v.id" @click="blk.variant = v.id">{{ v.label }}</button></div>
          </fieldset>

          <fieldset class="field">
            <legend class="label mb-2">Latar</legend>
            <select class="input max-w-xs" :value="bgKind" aria-label="Jenis latar" @change="setBgKind(($event.target as HTMLSelectElement).value)">
              <option value="none">Tanpa latar khusus</option><option value="color">Warna</option><option value="gradient">Gradasi</option><option value="image">Gambar</option>
            </select>
            <div v-if="colorBg" class="mt-3 flex items-center gap-3"><input v-model="colorBg.color" type="color" class="size-12 cursor-pointer rounded-lg border-[1.5px] border-line bg-card p-1" aria-label="Warna latar"><code class="text-sm uppercase">{{ colorBg.color }}</code></div>
            <div v-if="gradBg" class="mt-3 flex flex-wrap items-center gap-4">
              <label class="flex items-center gap-2 text-sm font-semibold">Dari <input v-model="gradBg.from" type="color" class="size-11 cursor-pointer rounded-lg border-[1.5px] border-line bg-card p-1"></label>
              <label class="flex items-center gap-2 text-sm font-semibold">Ke <input v-model="gradBg.to" type="color" class="size-11 cursor-pointer rounded-lg border-[1.5px] border-line bg-card p-1"></label>
              <select v-model.number="gradBg.angle" class="input !w-auto" aria-label="Arah gradasi"><option v-for="a in ANGLES" :key="a.v" :value="a.v">{{ a.l }}</option></select>
            </div>
            <div v-if="bgKind === 'image'" class="mt-3 grid gap-3">
              <input ref="fileInput" class="sr-only" type="file" :accept="ACCEPTED_IMAGE_TYPES" aria-label="Pilih gambar latar" @change="uploadBg(($event.target as HTMLInputElement).files)">
              <div class="flex flex-wrap items-center gap-3">
                <img v-if="imgBg && assetUrls[imgBg.imageKey]" :src="assetUrls[imgBg.imageKey]" alt="Gambar latar" class="h-16 w-28 rounded-lg object-cover">
                <button type="button" class="btn btn-ghost btn-xs" :disabled="uploading" @click="fileInput?.click()"><ImagePlus class="icon" aria-hidden="true" /> {{ imgBg ? 'Ganti gambar' : 'Unggah gambar' }}</button>
              </div>
              <label v-if="imgBg" class="flex items-center gap-3 text-sm font-semibold">Gelapkan gambar <input v-model.number="imgBg.overlay" type="range" min="0" max="80" step="10" class="max-w-[200px] accent-ink"> {{ imgBg.overlay }}%</label>
              <p v-if="!imgBg" class="hint">Pilih gambar JPG/PNG/WebP (maks 10 MB). Latar gambar baru berlaku setelah diunggah.</p>
            </div>
          </fieldset>

          <fieldset v-if="sel !== 'cover'" class="field">
            <legend class="label mb-2">Warna teks</legend>
            <div class="flex flex-wrap gap-2">
              <button type="button" class="filter" :aria-pressed="blk.tone === 'default'" @click="blk.tone = 'default'">Ikuti tema</button>
              <button type="button" class="filter" :aria-pressed="blk.tone === 'light'" @click="blk.tone = 'light'">Terang (latar gelap)</button>
            </div>
          </fieldset>
          <p v-else class="hint -mt-3">Cover memakai foto sampul dari Galeri; teksnya selalu putih. Latar di atas hanya terlihat jika undangan belum punya foto.</p>

          <div>
            <div class="flex items-center justify-between gap-3">
              <h3 class="label !mb-0">Ornamen ({{ blk.ornaments.length }}/{{ MAX_ORNAMENTS_PER_BLOCK }})</h3>
              <button type="button" class="btn btn-ghost btn-xs" :disabled="blk.ornaments.length >= MAX_ORNAMENTS_PER_BLOCK" @click="pickerOpen = true"><Plus class="icon" aria-hidden="true" /> Tambah ornamen</button>
            </div>
            <p v-if="!blk.ornaments.length" class="hint mt-2">Belum ada ornamen. Tambahkan bunga, daun, bingkai, atau pembatas di posisi yang tersedia.</p>
            <ul class="mt-3 grid gap-3">
              <li v-for="(o, i) in blk.ornaments" :key="o.id" class="rounded-xl border-[1.5px] border-line p-3">
                <div class="flex items-center gap-3">
                  <div class="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-lg bg-sand-2 p-1" :style="tintable(o.ornament) ? { color: colorCss(o.color) } : undefined"><InvitationOrnamentArt :id="o.ornament" :custom="customMap" /></div>
                  <strong class="flex-1 text-sm">{{ nameOf(o.ornament) }}</strong>
                  <button type="button" class="icon-btn-plain !size-8 hover:!text-danger" :aria-label="`Hapus ${nameOf(o.ornament)}`" @click="removeOrnament(i)"><Trash2 class="icon" aria-hidden="true" /></button>
                </div>
                <div class="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <label class="field text-xs font-semibold">Posisi<select v-model="o.slot" class="input !h-10 text-sm"><option v-for="s in SLOT_IDS" :key="s" :value="s">{{ SLOT_LABEL[s] }}</option></select></label>
                  <label class="field text-xs font-semibold">Ukuran<select v-model="o.size" class="input !h-10 text-sm"><option v-for="s in ORNAMENT_SIZES" :key="s" :value="s">{{ SIZE_LABEL[s] }}</option></select></label>
                  <label class="field text-xs font-semibold">Warna<select v-model="o.color" class="input !h-10 text-sm"><option v-for="c in ORNAMENT_COLORS" :key="c" :value="c">{{ COLOR_LABEL[c] }}</option></select></label>
                  <label class="field text-xs font-semibold">Gerak<select v-model="o.animation" class="input !h-10 text-sm"><option v-for="a in ORNAMENT_ANIMATIONS" :key="a" :value="a">{{ ANIM_LABEL[a] }}</option></select></label>
                  <label class="field text-xs font-semibold">Transparansi {{ o.opacity }}%<input v-model.number="o.opacity" type="range" min="10" max="100" step="5" class="accent-ink"></label>
                  <label class="check self-end pb-2 text-xs"><input v-model="o.flip" type="checkbox"> Cerminkan</label>
                </div>
              </li>
            </ul>
          </div>
        </section>
      </div>

      <section ref="previewRoot" aria-labelledby="pv-h" class="xl:sticky xl:top-[calc(var(--topbar-h)+24px)]">
        <h2 id="pv-h" class="mb-3 text-lg font-extrabold">Pratinjau langsung</h2>
        <InvitationPreviewFrame><InvitationRenderer :renderer="tpl.renderer" :config="previewConfig" :data="previewData" preview /></InvitationPreviewFrame>
      </section>
    </div>

    <UiDialog v-model="pickerOpen" title="Pilih ornamen" description="Ornamen mengikuti warna dan posisi yang Anda pilih.">
      <div class="flex flex-wrap gap-2" role="group" aria-label="Kategori ornamen">
        <button type="button" class="filter" :aria-pressed="pickerCat === 'all'" @click="pickerCat = 'all'">Semua</button>
        <button v-for="(l, k) in CATEGORY_LABEL" :key="k" type="button" class="filter" :aria-pressed="pickerCat === k" @click="pickerCat = k">{{ l }}</button>
      </div>
      <ul class="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <li v-for="o in pickerList" :key="o.key">
          <button type="button" class="role-option !flex-col !items-stretch !gap-2 !p-3 text-center" @click="addOrnament(o.key)">
            <span class="grid h-20 place-items-center overflow-hidden rounded-lg bg-sand-2 p-2" :style="tintable(o.key) ? { color: cfg.palette.accent } : undefined"><span class="block w-full max-w-[110px]"><InvitationOrnamentArt :id="o.key" :custom="customMap" /></span></span>
            <span class="text-sm font-bold">{{ o.name }}<span v-if="o.custom" class="badge badge-accent ml-1.5">Kustom</span></span>
          </button>
        </li>
      </ul>
    </UiDialog>
  </div>
</template>
