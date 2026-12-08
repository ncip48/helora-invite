<script setup lang="ts">
import { Mail } from 'lucide-vue-next'
import type { InvitationSummary } from '#shared/types/invitation'

definePageMeta({ layout: 'dashboard', permission: 'invitation.view' })
useHead({ title: 'Pilih Undangan' })

const SECTIONS = ['couple', 'events', 'gallery', 'story', 'gifts', 'music', 'guests', 'rsvp']
const route = useRoute()
const next = computed(() => (SECTIONS.includes(String(route.query.next)) ? String(route.query.next) : 'couple'))
const { data } = await useFetch<InvitationSummary[]>('/api/invitations')
const activeId = useState<string | null>('invitation:activeId')

async function pick(i: InvitationSummary) {
  activeId.value = i.id
  await navigateTo(`/dashboard/invitations/${i.id}/${next.value}`)
}
</script>

<template>
  <div class="content">
    <p class="crumb">Pengelolaan Undangan</p>
    <h1 class="page-title">Pilih undangan</h1>
    <p class="page-lead">Pilih undangan yang ingin Anda kelola.</p>
    <div class="mt-8 grid gap-3">
      <UiEmptyState v-if="!data?.length" title="Belum ada undangan" text="Buat undangan terlebih dahulu." :icon="Mail">
        <NuxtLink to="/dashboard/invitations/new" class="btn btn-primary btn-sm">Buat undangan</NuxtLink>
      </UiEmptyState>
      <button v-for="i in data" :key="i.id" type="button" class="role-option" @click="pick(i)">
        <span class="role-option-tile"><Mail class="icon" aria-hidden="true" /></span>
        <span class="flex-1"><span class="role-option-name">{{ i.title }}</span><span class="role-option-desc">{{ i.coupleNames ?? 'Mempelai belum diisi' }}</span></span>
        <span :class="STATUS_BADGE[i.status]">{{ STATUS_LABEL[i.status] }}</span>
      </button>
    </div>
  </div>
</template>
