<script setup lang="ts">
import { ShieldCheck, Check } from 'lucide-vue-next'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Pilih role' })

const { user, logout } = useAuth()
const toast = useToast()
const pendingId = ref<string | null>(null)

async function choose(roleId: string) {
  pendingId.value = roleId
  try {
    user.value = await $fetch('/api/auth/switch-role', { method: 'POST', body: { roleId } })
    await navigateTo('/dashboard')
  } catch (e) {
    toast.show(apiError(e).message)
  } finally {
    pendingId.value = null
  }
}
</script>

<template>
  <h2 class="page-title">Pilih role</h2>
  <p class="page-lead">Akun Anda memiliki lebih dari satu role. Pilih role yang ingin digunakan sekarang — bisa diganti kapan saja.</p>

  <div class="mt-7 grid gap-3">
    <button
      v-for="role in user?.roles" :key="role.id" type="button" class="role-option" :disabled="pendingId !== null" @click="choose(role.id)"
    >
      <span class="role-option-tile"><ShieldCheck class="icon" aria-hidden="true" /></span>
      <span class="flex-1">
        <span class="role-option-name">{{ role.name }}</span>
        <span v-if="user?.activeRole?.id === role.id" class="role-option-desc">Sedang aktif</span>
      </span>
      <Check v-if="user?.activeRole?.id === role.id" class="icon text-xl text-accent-text" aria-hidden="true" />
    </button>
  </div>
  <p class="mt-7 text-sm"><button type="button" class="link" @click="logout">Keluar</button></p>
</template>
