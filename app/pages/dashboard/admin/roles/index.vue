<script setup lang="ts">
import { Plus, ShieldCheck } from 'lucide-vue-next'
import { createRoleSchema } from '#shared/schemas/rbac'

interface RoleRow { id: string; name: string; slug: string; description: string | null; isSystem: boolean; userCount: number; permissionCount: number }

definePageMeta({ layout: 'dashboard', permission: 'role.view' })
useHead({ title: 'Roles' })

const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const { data: roles, refresh } = await useFetch<RoleRow[]>('/api/roles')

const open = ref(false)
const editing = ref<RoleRow | null>(null)
const form = reactive({ name: '', slug: '', description: '' })
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openDialog(r?: RoleRow) {
  editing.value = r ?? null
  Object.assign(form, { name: r?.name ?? '', slug: r?.slug ?? '', description: r?.description ?? '' })
  errors.value = {}
  open.value = true
}
async function save() {
  errors.value = {}
  saving.value = true
  try {
    if (editing.value) {
      await $fetch(`/api/roles/${editing.value.id}`, { method: 'PATCH', body: { name: form.name, description: form.description || null } })
    } else {
      const parsed = createRoleSchema.safeParse({ ...form, description: form.description || undefined })
      if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
      await $fetch('/api/roles', { method: 'POST', body: parsed.data })
    }
    toast.show('Role disimpan.')
    open.value = false
    await refresh()
  } catch (e) {
    const err = apiError(e)
    errors.value = Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err.message }
  } finally { saving.value = false }
}
async function remove(r: RoleRow) {
  if (!(await confirm({ title: `Hapus role ${r.name}?`, description: `${r.userCount} user akan kehilangan role ini.`, confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`/api/roles/${r.id}`, { method: 'DELETE' }); toast.show('Role dihapus.'); await refresh() }
  catch (e) { toast.show(apiError(e).message) }
}
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Administrasi Sistem</p>
        <h1 class="page-title">Roles</h1>
        <p class="page-lead">Satu user dapat memiliki banyak role. Atur permission tiap role di halaman detail.</p>
      </div>
      <button v-if="can('role.create')" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah role
      </button>
    </div>

    <div class="mt-8">
      <UiEmptyState v-if="!roles?.length" title="Belum ada role" :icon="ShieldCheck" />
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Role</th>
              <th>Slug</th>
              <th>Permission</th>
              <th>User</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="r in roles" :key="r.id">
              <td data-label="Role"><strong>{{ r.name }}</strong><span v-if="r.isSystem"
                  class="badge ml-2">Sistem</span>
                <div class="text-[13px] text-muted max-md:hidden">{{ r.description }}</div>
              </td>
              <td data-label="Slug"><code>{{ r.slug }}</code></td>
              <td data-label="Permission">{{ r.slug === 'super-administrator' ? 'Semua' : r.permissionCount }}</td>
              <td data-label="User">{{ r.userCount }}</td>
              <td data-label="Aksi">
                <span class="inline-flex gap-2">
                  <NuxtLink :to="`/dashboard/admin/roles/${r.id}`" class="btn btn-ghost btn-xs">Permission</NuxtLink>
                  <button v-if="can('role.update')" class="btn btn-ghost btn-xs" @click="openDialog(r)">Ubah</button>
                  <button v-if="can('role.delete') && !r.isSystem" class="btn btn-danger btn-xs"
                    @click="remove(r)">Hapus</button>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <UiDialog v-model="open" :title="editing ? 'Ubah role' : 'Tambah role'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama" for="r-name" :error="errors.name"><input id="r-name" v-model="form.name"
            class="input" :aria-invalid="errors.name ? true : undefined"></FormsFormField>
        <FormsFormField label="Slug" for="r-slug" :error="errors.slug"
          :hint="editing ? 'Slug tidak dapat diubah.' : 'Huruf kecil, angka, tanda hubung.'"><input id="r-slug"
            v-model="form.slug" class="input" :disabled="!!editing" :aria-invalid="errors.slug ? true : undefined">
        </FormsFormField>
        <FormsFormField label="Deskripsi" for="r-desc" :error="errors.description"><textarea id="r-desc"
            v-model="form.description" class="input textarea" /></FormsFormField>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" @click="open = false">Batal</button>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">Simpan</button>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
