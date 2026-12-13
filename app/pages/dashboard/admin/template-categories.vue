<script setup lang="ts">
import { Plus, Tags } from 'lucide-vue-next'
import { categorySchema } from '#shared/schemas/template'

interface Cat { id: string; name: string; slug: string; sortOrder: number; templateCount: number }

definePageMeta({ layout: 'dashboard', permission: 'template-category.view' })
useHead({ title: 'Kategori Template' })

const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const { data: cats, refresh } = await useFetch<Cat[]>('/api/admin/template-categories')

const open = ref(false)
const editing = ref<Cat | null>(null)
const form = reactive({ name: '', slug: '', sortOrder: 0 })
const errors = ref<Record<string, string>>({})
const saving = ref(false)
function openDialog(c?: Cat) { editing.value = c ?? null; Object.assign(form, { name: c?.name ?? '', slug: c?.slug ?? '', sortOrder: c?.sortOrder ?? 0 }); errors.value = {}; open.value = true }
watch(() => form.name, (n) => { if (!editing.value) form.slug = slugify(n) })

async function save() {
  errors.value = {}
  const parsed = categorySchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(editing.value ? `/api/admin/template-categories/${editing.value.id}` : '/api/admin/template-categories', { method: editing.value ? 'PATCH' : 'POST', body: parsed.data })
    open.value = false; toast.show('Kategori disimpan.'); await refresh()
  } catch (e) { const a = apiError(e); errors.value = Object.keys(a.fieldErrors).length ? a.fieldErrors : { form: a.message } } finally { saving.value = false }
}
async function remove(c: Cat) {
  if (!(await confirm({ title: `Hapus kategori ${c.name}?`, description: c.templateCount ? `${c.templateCount} template akan menjadi tanpa kategori.` : undefined, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`/api/admin/template-categories/${c.id}`, { method: 'DELETE' }); toast.show('Kategori dihapus.'); await refresh() } catch (e) { toast.show(apiError(e).message) }
}
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Administrasi Sistem</p>
        <h1 class="page-title">Kategori Template</h1>
      </div>
      <button v-if="can('template-category.create')" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah kategori
      </button>
    </div>
    <div class="mt-8">
      <UiEmptyState v-if="!cats?.length" title="Belum ada kategori" :icon="Tags" />
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Slug</th>
              <th>Urutan</th>
              <th>Template</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in cats" :key="c.id">
              <td data-label="Nama"><strong>{{ c.name }}</strong></td>
              <td data-label="Slug"><code>{{ c.slug }}</code></td>
              <td data-label="Urutan">{{ c.sortOrder }}</td>
              <td data-label="Template">{{ c.templateCount }}</td>
              <td data-label="Aksi"><span class="inline-flex gap-2">
                  <button v-if="can('template-category.update')" class="btn btn-ghost btn-xs"
                    @click="openDialog(c)">Ubah</button>
                  <button v-if="can('template-category.delete')" class="btn btn-danger btn-xs"
                    @click="remove(c)">Hapus</button></span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <UiDialog v-model="open" :title="editing ? 'Ubah kategori' : 'Tambah kategori'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama" for="c-name" :error="errors.name"><input id="c-name" v-model="form.name"
            class="input"></FormsFormField>
        <FormsFormField label="Slug" for="c-slug" :error="errors.slug"><input id="c-slug" v-model="form.slug"
            class="input"></FormsFormField>
        <FormsFormField label="Urutan" for="c-ord" :error="errors.sortOrder"><input id="c-ord"
            v-model.number="form.sortOrder" class="input" type="number" min="0"></FormsFormField>
        <div class="dialog-actions"><button type="button" class="btn btn-ghost"
            @click="open = false">Batal</button><button type="submit" class="btn btn-primary btn-sm"
            :disabled="saving">Simpan</button></div>
      </form>
    </UiDialog>
  </div>
</template>
