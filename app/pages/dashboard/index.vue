<script setup lang="ts">
import { Mail, Plus } from 'lucide-vue-next'
import type { InvitationSummary } from '#shared/types/invitation'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Dashboard' })

const { user, can } = useAuth()
const { data } = await useFetch<InvitationSummary[]>('/api/invitations', { immediate: can('invitation.view'), default: () => [] })
const stats = computed(() => ({
  total: data.value.length,
  published: data.value.filter((i) => i.status === 'PUBLISHED').length,
  draft: data.value.filter((i) => i.status === 'DRAFT').length
}))
const { data: summary } = await useFetch<{ guests: number | null; rsvp: { total: number; attending: number; notAttending: number; maybe: number; headcount: number } | null }>('/api/dashboard/summary', { immediate: can('invitation.view') })
const recent = computed(() => data.value.slice(0, 5))
const incomplete = computed(() => data.value.filter((i) => i.status !== 'ARCHIVED' && (!i.completion.couple || !i.completion.events)).slice(0, 5))
</script>

<template>
  <div class="content content-wide">
    <p class="crumb">Workspace</p>
    <h1 class="page-title">Halo, {{ user?.name.split(' ')[0] }}</h1>
    <p class="page-lead">Anda masuk sebagai <strong>{{ user?.activeRole?.name }}</strong>.</p>

    <template v-if="can('invitation.view')">
      <div class="mt-8 grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        <div class="stat"><div class="stat-value">{{ stats.total }}</div><div class="stat-label">Total undangan</div></div>
        <div class="stat"><div class="stat-value">{{ stats.published }}</div><div class="stat-label">Tayang</div></div>
        <div class="stat"><div class="stat-value">{{ stats.draft }}</div><div class="stat-label">Draft</div></div>
        <div v-if="summary?.guests !== null && summary?.guests !== undefined" class="stat"><div class="stat-value">{{ summary.guests }}</div><div class="stat-label">Total tamu</div></div>
        <template v-if="summary?.rsvp">
          <div class="stat"><div class="stat-value">{{ summary.rsvp.total }}</div><div class="stat-label">Total RSVP</div></div>
          <div class="stat"><div class="stat-value">{{ summary.rsvp.headcount }}</div><div class="stat-label">Orang akan hadir ({{ summary.rsvp.attending }} konfirmasi · {{ summary.rsvp.notAttending }} tidak · {{ summary.rsvp.maybe }} ragu)</div></div>
        </template>
      </div>

      <div class="mt-2 grid gap-6 lg:grid-cols-2">
        <section aria-labelledby="recent-h">
          <h2 id="recent-h" class="section-label">Undangan terbaru</h2>
          <UiEmptyState v-if="!recent.length" title="Belum ada undangan" text="Buat undangan pertama Anda dan bagikan kebahagiaan." :icon="Mail">
            <NuxtLink v-if="can('invitation.create')" to="/dashboard/invitations/new" class="btn btn-primary btn-sm"><Plus class="icon" aria-hidden="true" /> Buat undangan</NuxtLink>
          </UiEmptyState>
          <ul v-else class="card divide-y divide-line">
            <li v-for="i in recent" :key="i.id" class="flex items-center justify-between gap-3 px-5 py-3.5">
              <NuxtLink :to="`/dashboard/invitations/${i.id}`" class="min-w-0"><strong class="block truncate hover:underline">{{ i.title }}</strong><span class="block truncate text-[13px] text-muted">{{ i.coupleNames ?? 'Mempelai belum diisi' }}</span></NuxtLink>
              <span :class="STATUS_BADGE[i.status]">{{ STATUS_LABEL[i.status] }}</span>
            </li>
          </ul>
        </section>
        <section aria-labelledby="todo-h">
          <h2 id="todo-h" class="section-label">Perlu dilengkapi</h2>
          <p v-if="!incomplete.length" class="card card-pad text-sm text-muted">Semua undangan aktif sudah lengkap.</p>
          <ul v-else class="card divide-y divide-line">
            <li v-for="i in incomplete" :key="i.id" class="px-5 py-3.5">
              <NuxtLink :to="`/dashboard/invitations/${i.id}`" class="font-bold hover:underline">{{ i.title }}</NuxtLink>
              <span class="mt-0.5 block text-[13px] text-muted">Kurang: {{ [!i.completion.couple && 'informasi mempelai', !i.completion.events && 'acara'].filter(Boolean).join(', ') }}</span>
            </li>
          </ul>
        </section>
      </div>
    </template>
    <p v-else class="card card-pad mt-8 text-sm text-muted">Role aktif Anda tidak memiliki akses ke undangan. Gunakan menu Administrasi Sistem di sidebar.</p>

    <div class="mt-8 flex flex-wrap gap-3">
      <NuxtLink v-if="can('invitation.create')" to="/dashboard/invitations/new" class="btn btn-primary btn-sm"><Plus class="icon" aria-hidden="true" /> Buat undangan</NuxtLink>
      <NuxtLink to="/dashboard/profile" class="btn btn-ghost">Profil & password</NuxtLink>
    </div>
  </div>
</template>
