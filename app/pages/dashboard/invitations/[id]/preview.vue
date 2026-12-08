<script setup lang="ts">
import type { RenderPayload } from '#shared/types/render'

definePageMeta({ permission: 'invitation.view' })
const { invitation } = useInvitationContext()
const { data, error, refresh, status } = await useFetch<RenderPayload>(() => `/api/invitations/${invitation.value.id}/render`, { key: `render-${invitation.value.id}` })
onActivated(refresh)
const incomplete = computed(() => !invitation.value.completion.couple || !invitation.value.completion.events)
</script>

<template>
  <div>
    <div class="flex flex-wrap items-center justify-between gap-3">
    <p class="page-lead !mt-0">Pratinjau dengan data undangan Anda saat ini
      <template v-if="invitation.status !== 'PUBLISHED'">— hanya terlihat oleh anggota undangan.</template>
    </p>
    <a :href="`/preview/${invitation.id}`" target="_blank" rel="noopener" class="btn btn-ghost">Buka layar penuh</a>
    </div>
    <div v-if="incomplete" class="alert alert-info mt-4">Informasi mempelai dan/atau acara belum lengkap, sehingga beberapa bagian pratinjau masih kosong.</div>
    <div v-if="error" class="alert alert-danger mt-4" role="alert">Pratinjau gagal dimuat. <button class="link" @click="refresh()">Coba lagi</button></div>
    <div v-else-if="status === 'pending' && !data" class="empty-state mt-6"><span class="spinner mx-auto" /></div>
    <InvitationPreviewFrame v-else-if="data" class="mt-5">
      <InvitationRenderer :renderer="data.renderer" :config="data.config" :data="data.data" preview />
    </InvitationPreviewFrame>
  </div>
</template>
