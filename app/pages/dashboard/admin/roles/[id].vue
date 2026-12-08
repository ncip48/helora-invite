<script setup lang="ts">
import { ChevronLeft } from 'lucide-vue-next'

interface RoleDetail { id: string; name: string; slug: string; description: string | null; isSystem: boolean; permissions: string[] }
interface PermissionRow { id: string; slug: string; name: string; module: string; action: string }

definePageMeta({ layout: 'dashboard', permission: 'role.view' })
const route = useRoute()
const { can, user } = useAuth()
const toast = useToast()

const { data: role, refresh } = await useFetch<RoleDetail>(`/api/roles/${route.params.id}`)
const { data: permissions } = await useFetch<PermissionRow[]>('/api/permissions')
useHead({ title: role.value ? `Permission · ${role.value.name}` : 'Role' })

const selected = ref(new Set(role.value?.permissions ?? []))
const isSuper = computed(() => role.value?.slug === 'super-administrator')
const readOnly = computed(() => isSuper.value || !can('role.update'))
const saving = ref(false)

const groups = computed(() => {
  const map = new Map<string, PermissionRow[]>()
  for (const p of permissions.value ?? []) map.set(p.module, [...(map.get(p.module) ?? []), p])
  return [...map.entries()]
})
// Actor hanya boleh MENAMBAH permission yang dimilikinya (server menegakkan aturan ini juga).
const grantable = (slug: string) => selected.value.has(slug) || user.value?.activeRole?.slug === 'super-administrator' || can(slug)

function toggle(slug: string, on: boolean) { on ? selected.value.add(slug) : selected.value.delete(slug); selected.value = new Set(selected.value) }
function toggleModule(items: PermissionRow[], on: boolean) { for (const p of items) if (grantable(p.slug)) toggle(p.slug, on) }
const allOn = (items: PermissionRow[]) => items.every((p) => selected.value.has(p.slug))

async function save() {
  saving.value = true
  try {
    await $fetch(`/api/roles/${route.params.id}/permissions`, { method: 'PUT', body: { permissions: [...selected.value] } })
    toast.show('Permission disimpan.')
    await refresh()
  } catch (e) { toast.show(apiError(e).message) } finally { saving.value = false }
}
</script>

<template>
  <div v-if="role" class="content content-wide">
    <NuxtLink to="/dashboard/admin/roles" class="crumb"><ChevronLeft class="icon" aria-hidden="true" /> Roles</NuxtLink>
    <div class="page-head">
      <div>
        <h1 class="page-title">{{ role.name }}</h1>
        <p class="page-lead">{{ role.description }}</p>
      </div>
      <button v-if="!readOnly" class="btn btn-primary btn-sm" :disabled="saving" @click="save">Simpan perubahan</button>
    </div>
    <div v-if="isSuper" class="alert alert-info mt-6">Super Administrator otomatis memiliki seluruh permission dan tidak dapat diubah.</div>

    <div class="mt-8 grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-4">
      <section v-for="[module, items] in groups" :key="module" class="matrix-group">
        <div class="matrix-head">
          <h2 class="matrix-title">{{ module.replace('-', ' ') }}</h2>
          <label v-if="!readOnly" class="check text-xs"><input type="checkbox" :checked="allOn(items)" @change="toggleModule(items, ($event.target as HTMLInputElement).checked)"> Semua</label>
        </div>
        <div class="grid gap-2.5">
          <label v-for="p in items" :key="p.id" class="check">
            <input type="checkbox" :checked="isSuper || selected.has(p.slug)" :disabled="readOnly || !grantable(p.slug)" @change="toggle(p.slug, ($event.target as HTMLInputElement).checked)">
            {{ p.action }}
          </label>
        </div>
      </section>
    </div>
  </div>
</template>
