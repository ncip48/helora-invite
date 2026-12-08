<script setup lang="ts">
import { LogOut, Repeat } from 'lucide-vue-next'

const { user, logout } = useAuth()
const initials = computed(() =>
  (user.value?.name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('')
)
</script>

<template>
  <header class="topbar">
    <NuxtLink to="/dashboard" aria-label="Helora Invite — Dashboard"><UiLogo compact /></NuxtLink>
    <div class="topbar-spacer" />
    <template v-if="user">
      <span v-if="user.activeRole" class="role-badge">{{ user.activeRole.name }}</span>
      <NuxtLink v-if="user.roles.length > 1" to="/select-role" class="btn btn-ghost" aria-label="Ganti role">
        <Repeat class="icon" aria-hidden="true" /><span class="max-sm:hidden">Ganti role</span>
      </NuxtLink>
      <div class="user-chip">
        <span class="avatar" aria-hidden="true">{{ initials }}</span>
        <span class="user-meta"><strong>{{ user.name }}</strong><span>{{ user.email }}</span></span>
      </div>
      <button type="button" class="btn btn-ghost" @click="logout">
        <LogOut class="icon" aria-hidden="true" /><span class="max-sm:hidden">Keluar</span>
      </button>
    </template>
  </header>
</template>
