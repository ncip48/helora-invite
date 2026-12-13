<script setup lang="ts">
import { Plus, Search, Users } from 'lucide-vue-next'
import { format } from 'date-fns'
import { createUserSchema } from '#shared/schemas/rbac'
import type { RoleSummary } from '#shared/types/auth'

interface UserRow { id: string; name: string; email: string; disabledAt: string | null; createdAt: string; roles: RoleSummary[] }

definePageMeta({ layout: 'dashboard', permission: 'user.view' })
useHead({ title: 'Users' })

const { can, user: me } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()

const search = ref('')
const q = refDebounced(search, 300)
const page = ref(1)
watch(q, () => (page.value = 1))
const { data, refresh, status } = await useFetch<{ items: UserRow[]; total: number; pageSize: number }>('/api/users', { query: { q, page } })
const { data: roles } = await useFetch<(RoleSummary & { isSystem: boolean })[]>('/api/roles')
const pages = computed(() => Math.max(1, Math.ceil((data.value?.total ?? 0) / (data.value?.pageSize ?? 15))))

// ---- dialog tambah / ubah
const open = ref(false)
const editing = ref<UserRow | null>(null)
const form = reactive({ name: '', email: '', password: '', roleIds: [] as string[], disabled: false })
const errors = ref<Record<string, string>>({})
const saving = ref(false)

function openDialog(u?: UserRow) {
  editing.value = u ?? null
  Object.assign(form, { name: u?.name ?? '', email: u?.email ?? '', password: '', roleIds: u?.roles.map((r) => r.id) ?? [], disabled: !!u?.disabledAt })
  errors.value = {}
  open.value = true
}

async function save() {
  errors.value = {}
  saving.value = true
  try {
    if (editing.value) {
      const id = editing.value.id
      if (can('user.update')) await $fetch(`/api/users/${id}`, { method: 'PATCH', body: { name: form.name, email: form.email, disabled: form.disabled } })
      if (can('role.assign')) await $fetch(`/api/users/${id}/roles`, { method: 'PUT', body: { roleIds: form.roleIds } })
      toast.show('User diperbarui.')
    } else {
      const parsed = createUserSchema.safeParse(form)
      if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
      await $fetch('/api/users', { method: 'POST', body: parsed.data })
      toast.show('User dibuat.')
    }
    open.value = false
    await refresh()
  } catch (e) {
    const err = apiError(e)
    errors.value = Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err.message }
  } finally { saving.value = false }
}

async function remove(u: UserRow) {
  if (!(await confirm({ title: `Hapus ${u.name}?`, description: 'Akun dan sesinya akan dihapus permanen.', confirmLabel: 'Hapus', danger: true }))) return
  try { await $fetch(`/api/users/${u.id}`, { method: 'DELETE' }); toast.show('User dihapus.'); await refresh() }
  catch (e) { toast.show(apiError(e).message) }
}
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Administrasi Sistem</p>
        <h1 class="page-title">Users</h1>
        <p class="page-lead">Kelola akun pengguna dan role-nya.</p>
      </div>
      <button v-if="can('user.create')" class="btn btn-primary btn-sm" @click="openDialog()">
        <Plus class="icon" aria-hidden="true" /> Tambah user
      </button>
    </div>

    <div class="input-wrap mt-7 max-w-sm">
      <input v-model="search" class="input input-action" type="search" placeholder="Cari nama atau email"
        aria-label="Cari user">
      <span class="input-addon pointer-events-none">
        <Search class="icon" aria-hidden="true" />
      </span>
    </div>

    <div class="mt-5">
      <div v-if="status === 'pending' && !data" class="empty-state"><span class="spinner mx-auto" /></div>
      <UiEmptyState v-else-if="!data?.items.length" title="Tidak ada user" text="Coba kata kunci lain." :icon="Users" />
      <div v-else class="table-wrap">
        <table class="table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Dibuat</th>
              <th><span class="sr-only">Aksi</span></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="u in data.items" :key="u.id">
              <td data-label="Nama"><strong>{{ u.name }}</strong><span v-if="u.id === me?.id"
                  class="badge badge-accent ml-2">Anda</span></td>
              <td data-label="Email">{{ u.email }}</td>
              <td data-label="Role"><span class="inline-flex flex-wrap justify-end gap-1"><span v-for="r in u.roles"
                    :key="r.id" class="badge">{{ r.name }}</span><span v-if="!u.roles.length"
                    class="text-muted">—</span></span></td>
              <td data-label="Status"><span class="badge" :class="u.disabledAt ? 'badge-danger' : 'badge-success'">{{
                u.disabledAt ? 'Nonaktif' : 'Aktif' }}</span></td>
              <td data-label="Dibuat">{{ format(new Date(u.createdAt), 'dd MMM yyyy') }}</td>
              <td data-label="Aksi">
                <span class="inline-flex gap-2">
                  <button v-if="can('user.update') || can('role.assign')" class="btn btn-ghost btn-xs"
                    @click="openDialog(u)">Ubah</button>
                  <button v-if="can('user.delete') && u.id !== me?.id" class="btn btn-danger btn-xs"
                    @click="remove(u)">Hapus</button>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="pages > 1" class="pager">
        <span>Halaman {{ page }} dari {{ pages }}</span>
        <span class="flex gap-2">
          <button class="btn btn-ghost btn-xs" :disabled="page <= 1" @click="page--">Sebelumnya</button>
          <button class="btn btn-ghost btn-xs" :disabled="page >= pages" @click="page++">Berikutnya</button>
        </span>
      </div>
    </div>

    <UiDialog v-model="open" :title="editing ? 'Ubah user' : 'Tambah user'">
      <form class="grid gap-4" novalidate @submit.prevent="save">
        <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
        <FormsFormField label="Nama" for="u-name" :error="errors.name"><input id="u-name" v-model="form.name"
            class="input" :aria-invalid="errors.name ? true : undefined"></FormsFormField>
        <FormsFormField label="Email" for="u-email" :error="errors.email"><input id="u-email" v-model="form.email"
            class="input" type="email" :aria-invalid="errors.email ? true : undefined"></FormsFormField>
        <FormsFormField v-if="!editing" label="Password awal" for="u-pw" :error="errors.password"
          hint="Minimal 8 karakter, huruf dan angka.">
          <FormsFormPasswordInput id="u-pw" v-model="form.password" autocomplete="new-password"
            :invalid="!!errors.password" />
        </FormsFormField>
        <fieldset v-if="can('role.assign')" class="field">
          <legend class="label mb-2">Role</legend>
          <div class="check-grid">
            <label v-for="r in roles" :key="r.id" class="check"><input v-model="form.roleIds" type="checkbox"
                :value="r.id"> {{ r.name }}</label>
          </div>
        </fieldset>
        <label v-if="editing && can('user.update')" class="check"><input v-model="form.disabled" type="checkbox">
          Nonaktifkan akun</label>
        <div class="dialog-actions">
          <button type="button" class="btn btn-ghost" @click="open = false">Batal</button>
          <button type="submit" class="btn btn-primary btn-sm" :disabled="saving">Simpan</button>
        </div>
      </form>
    </UiDialog>
  </div>
</template>
