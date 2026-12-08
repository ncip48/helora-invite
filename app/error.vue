<script setup lang="ts">
import type { NuxtError } from '#app'
const props = defineProps<{ error: NuxtError }>()
const route = useRoute()
const isPublic = computed(() => route.path.startsWith('/i/'))
const is403 = computed(() => props.error.statusCode === 403)
const is404 = computed(() => props.error.statusCode === 404)
</script>

<template>
  <main class="grid min-h-screen place-items-center px-6">
    <div class="card card-pad max-w-md text-center">
      <p class="badge badge-accent mb-4">Error {{ error.statusCode }}</p>
      <h1 class="page-title">{{ is403 ? 'Akses ditolak' : isPublic && is404 ? 'Undangan tidak ditemukan' : is404 ? 'Halaman tidak ditemukan' : 'Terjadi kesalahan' }}</h1>
      <p class="page-lead">{{ is403 ? 'Role aktif Anda tidak memiliki izin untuk halaman ini.' : isPublic && is404 ? 'Tautan ini tidak valid, atau undangan belum/tidak lagi dipublikasikan. Hubungi pengirim undangan.' : 'Silakan kembali ke halaman utama.' }}</p>
      <button v-if="!isPublic" class="btn btn-primary btn-sm mt-6" @click="clearError({ redirect: '/dashboard' })">Kembali ke dashboard</button>
    </div>
  </main>
</template>
