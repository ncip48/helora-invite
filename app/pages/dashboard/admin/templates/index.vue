<script setup lang="ts">
import { Plus, LayoutTemplate } from 'lucide-vue-next'
import { createTemplateSchema } from '#shared/schemas/template'
import { RENDERERS, RENDERER_KEYS } from '#shared/templates/registry'

interface Row { id: string; key: string; renderer: string; name: string; status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'; isActive: boolean; thumbnailUrl: string | null; category: { name: string } | null; invitationCount: number }

definePageMeta({ layout: 'dashboard', permission: 'template.update' })
useHead({ title: 'Templates' })

const { can } = useAuth()
const toast = useToast()
const { data: templates, refresh } = await useFetch<Row[]>('/api/admin/templates')
const { data: categories } = await useFetch<{ id: string; name: string }[]>('/api/admin/template-categories', { default: () => [] })

const open = ref(false)
const form = reactive({ name: '', key: '', renderer: RENDERER_KEYS[0] as string, categoryId: '', description: '' })
const errors = ref<Record<string, string>>({})
const saving = ref(false)
function openDialog() { Object.assign(form, { name: '', key: '', renderer: RENDERER_KEYS[0], categoryId: '', description: '' }); errors.value = {}; open.value = true }
watch(() => form.name, (n) => { if (!form.key || form.key === slugify(n.slice(0, -1))) form.key = slugify(n) })

async function create() {
  errors.value = {}
  const parsed = createTemplateSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    const t = await $fetch<{ id: string }>('/api/admin/templates', { method: 'POST', body: parsed.data })
    toast.show('Template dibuat sebagai draft.')
    await navigateTo(`/dashboard/admin/templates/${t.id}`)
  } catch (e) {
    const a = apiError(e)
    errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message }
  } finally { saving.value = false }
}
const STATUS = { DRAFT: ['badge', 'Draft'], PUBLISHED: ['badge badge-success', 'Tayang'], ARCHIVED: ['badge badge-danger', 'Arsip'] } as const
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Administrasi Sistem</p>
        <h1 class="page-title">Templates</h1>
        <p class="page-lead">Template memakai renderer bawaan sistem dengan warna, font, dan section yang bisa diatur.
        </p>
      </div>
      <button v-if="can('template.create')" class="btn btn-primary btn-sm" @click="openDialog">
        <Plus class="icon" aria-hidden="true" /> Tambah template
      </button>
    </div>

    <div class="mt-8">
      <UiEmptyState v-if="!templates?.length" title="Belum ada template" :icon="LayoutTemplate" />
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Template</th>
              <th>Renderer</th>
              <th>Kategori</th>
              <th>Status</th>
              <th>Dipakai</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="t in templates" :key="t.id">
              <td data-label="Template">
                <div class="flex items-center gap-3 max-md:justify-end">
                  <img v-if="t.thumbnailUrl" :src="t.thumbnailUrl" alt=""
                    class="size-11 shrink-0 rounded-lg object-cover">
                  <span v-else class="avatar !size-11 !rounded-lg" aria-hidden="true">
                    <LayoutTemplate class="icon" />
                  </span>
                  <span class="text-left"><strong class="block">{{ t.name }}</strong><code
                      class="text-xs">{{ t.key }}</code></span>
                </div>
              </td>
              <td data-label="Renderer">{{ RENDERERS[t.renderer as keyof typeof RENDERERS]?.name ?? t.renderer }}</td>
              <td data-label="Kategori">{{ t.category?.name ?? '—' }}</td>
              <td data-label="Status"><span :class="STATUS[t.status][0]">{{ STATUS[t.status][1] }}</span><span
                  v-if="!t.isActive" class="badge badge-danger ml-1.5">Nonaktif</span></td>
              <td data-label="Dipakai">{{ t.invitationCount }} undangan</td>
              <td data-label="Aksi"><span class="inline-flex gap-2">
                  <NuxtLink :to="`/dashboard/admin/templates/${t.id}`" class="btn btn-ghost btn-xs">Kelola</NuxtLink>
                  <NuxtLink :to="`/dashboard/admin/templates/${t.id}/builder`" class="btn btn-dark btn-xs">Builder
                  </NuxtLink>
                </span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <UiDialog v-model="open" title="Tambah template"
      description="Pilih renderer, lalu atur tampilannya di halaman berikutnya.">
      <form class="grid gap-4" novalidate @submit.prevent="create">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama" for="t-name" :error="errors.name"><input id="t-name" v-model="form.name"
            class="input" :aria-invalid="errors.name ? true : undefined"></FormsFormField>
        <FormsFormField label="Key" for="t-key" :error="errors.key"
          hint="Pengenal unik, tidak bisa diubah. Contoh: classic-rose"><input id="t-key" v-model="form.key"
            class="input" :aria-invalid="errors.key ? true : undefined"></FormsFormField>
        <FormsFormField label="Renderer" for="t-renderer" :error="errors.renderer"
          :hint="RENDERERS[form.renderer as keyof typeof RENDERERS]?.description">
          <select id="t-renderer" v-model="form.renderer" class="input">
            <option v-for="k in RENDERER_KEYS" :key="k" :value="k">{{ RENDERERS[k].name }}</option>
          </select>
        </FormsFormField>
        <FormsFormField label="Kategori" for="t-cat"><select id="t-cat" v-model="form.categoryId" class="input">
            <option value="">Tanpa kategori</option>
            <option v-for="c in categories" :key="c.id" :value="c.id">{{ c.name }}</option>
          </select></FormsFormField>
        <FormsFormField label="Deskripsi" for="t-desc" :error="errors.description"><textarea id="t-desc"
            v-model="form.description" class="input textarea" maxlength="300" /></FormsFormField>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="open = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Buat template</button></div>
      </form>
    </UiDialog>
  </div>
</template>
