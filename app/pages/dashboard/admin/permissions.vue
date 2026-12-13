<script setup lang="ts">
import { Plus, KeyRound } from 'lucide-vue-next'
import { createPermissionSchema } from '#shared/schemas/rbac'

interface PermRow { id: string; slug: string; name: string; description: string | null; module: string; action: string; roleCount: number }

definePageMeta({ layout: 'dashboard', permission: 'permission.view' })
useHead({ title: 'Permissions' })

const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const { data: perms, refresh } = await useFetch<PermRow[]>('/api/permissions')

const open = ref(false)
const editing = ref<PermRow | null>(null)
const form = reactive({ module: '', action: '', name: '', description: '' })
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openDialog(p?: PermRow) {
  editing.value = p ?? null
  Object.assign(form, { module: p?.module ?? '', action: p?.action ?? '', name: p?.name ?? '', description: p?.description ?? '' })
  errors.value = {}
  open.value = true
}
async function save() {
  errors.value = {}
  saving.value = true
  try {
    if (editing.value) {
      await $fetch(`/api/permissions/${editing.value.id}`, { method: 'PATCH', body: { name: form.name, description: form.description || null } })
    } else {
      const parsed = createPermissionSchema.safeParse({ ...form, description: form.description || undefined })
      if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
      await $fetch('/api/permissions', { method: 'POST', body: parsed.data })
    }
    toast.show('Permission disimpan.')
    open.value = false
    await refresh()
  } catch (e) {
    const err = apiError(e)
    errors.value = Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err.message }
  } finally { saving.value = false }
}
async function remove(p: PermRow) {
  if (!(await confirm({ title: `Hapus ${p.slug}?`, description: `Dicabut dari ${p.roleCount} role.`, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`/api/permissions/${p.id}`, { method: 'DELETE' }); toast.show('Permission dihapus.'); await refresh() }
  catch (e) { toast.show(apiError(e).message) }
}
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Administrasi Sistem</p>
        <h1 class="page-title">Permissions</h1>
        <p class="page-lead">Daftar izin yang dapat diberikan ke role. Format slug: <code>modul.aksi</code>.</p>
      </div>
      <button v-if="can('permission.create')" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah permission
      </button>
    </div>

    <div class="mt-8">
      <UiEmptyState v-if="!perms?.length" title="Belum ada permission" :icon="KeyRound" />
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Slug</th>
              <th>Nama</th>
              <th>Modul</th>
              <th>Role</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in perms" :key="p.id">
              <td data-label="Slug"><code>{{ p.slug }}</code></td>
              <td data-label="Nama">{{ p.name }}</td>
              <td data-label="Modul"><span class="badge">{{ p.module }}</span></td>
              <td data-label="Role">{{ p.roleCount }}</td>
              <td data-label="Aksi">
                <span class="inline-flex gap-2">
                  <button v-if="can('permission.update')" class="btn btn-ghost btn-xs"
                    @click="openDialog(p)">Ubah</button>
                  <button v-if="can('permission.delete')" class="btn btn-danger btn-xs"
                    @click="remove(p)">Hapus</button>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <UiDialog v-model="open" :title="editing ? 'Ubah permission' : 'Tambah permission'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <div class="grid grid-cols-2 gap-3">
          <FormsFormField label="Modul" for="p-mod" :error="errors.module"><input id="p-mod" v-model="form.module"
              class="input" :disabled="!!editing" :aria-invalid="errors.module ? true : undefined"></FormsFormField>
          <FormsFormField label="Aksi" for="p-act" :error="errors.action"><input id="p-act" v-model="form.action"
              class="input" :disabled="!!editing" :aria-invalid="errors.action ? true : undefined"></FormsFormField>
        </div>
        <FormsFormField label="Nama" for="p-name" :error="errors.name"><input id="p-name" v-model="form.name"
            class="input" :aria-invalid="errors.name ? true : undefined"></FormsFormField>
        <FormsFormField label="Deskripsi" for="p-desc" :error="errors.description"><textarea id="p-desc"
            v-model="form.description" class="input textarea" /></FormsFormField>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" @click="open = false">Batal</button>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">Simpan</button>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
