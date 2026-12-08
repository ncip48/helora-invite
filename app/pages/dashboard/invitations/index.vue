<script setup lang="ts">
import { Plus, Mail, Link as LinkIcon, Copy, Trash2 } from 'lucide-vue-next'
import type { InvitationSummary } from '#shared/types/invitation'

definePageMeta({ layout: 'dashboard', permission: 'invitation.view' })
useHead({ title: 'Undangan Saya' })

const { can } = useAuth()
const actions = useInvitationActions()
const filter = ref<'ALL' | 'DRAFT' | 'PUBLISHED' | 'ARCHIVED'>('ALL')
const { data, refresh, status } = await useFetch<InvitationSummary[]>('/api/invitations')
const rows = computed(() => (data.value ?? []).filter((i) => filter.value === 'ALL' || i.status === filter.value))
const isOwner = (i: InvitationSummary) => i.accessLevel === 'OWNER' || can('invitation.manage-all')

async function run(fn: () => Promise<unknown>) { await fn(); await refresh() }
async function duplicate(i: InvitationSummary) {
  const id = await actions.duplicate(i)
  if (id) await navigateTo(`/dashboard/invitations/${id}`)
}
</script>

<template>
  <div class="content content-wide">
    <div class="page-head">
      <div>
        <p class="crumb">Workspace</p>
        <h1 class="page-title">Undangan Saya</h1>
        <p class="page-lead">Semua undangan yang Anda miliki atau kelola.</p>
      </div>
      <NuxtLink v-if="can('invitation.create')" to="/dashboard/invitations/new" class="btn btn-primary btn-sm"><Plus class="icon" aria-hidden="true" /> Buat undangan</NuxtLink>
    </div>

    <div class="mt-7 flex flex-wrap gap-2" role="group" aria-label="Filter status">
      <button v-for="[v, l] in ([['ALL', 'Semua'], ['PUBLISHED', 'Tayang'], ['DRAFT', 'Draft'], ['ARCHIVED', 'Arsip']] as const)" :key="v" class="filter" :aria-pressed="filter === v" @click="filter = v">{{ l }}</button>
    </div>

    <div class="mt-5">
      <div v-if="status === 'pending' && !data" class="empty-state"><span class="spinner mx-auto" /></div>
      <UiEmptyState v-else-if="!rows.length" :title="data?.length ? 'Tidak ada undangan dengan status ini' : 'Belum ada undangan'" :text="data?.length ? undefined : 'Buat undangan pertama Anda dan bagikan kebahagiaan.'" :icon="Mail">
        <NuxtLink v-if="!data?.length && can('invitation.create')" to="/dashboard/invitations/new" class="btn btn-primary btn-sm"><Plus class="icon" aria-hidden="true" /> Buat undangan</NuxtLink>
      </UiEmptyState>
      <div v-else class="table-wrap">
        <table class="table">
          <thead><tr><th>Undangan</th><th>Tanggal acara</th><th>Template</th><th>Status</th><th>Diperbarui</th><th><span class="sr-only">Aksi</span></th></tr></thead>
          <tbody>
            <tr v-for="i in rows" :key="i.id">
              <td data-label="Undangan">
                <div class="flex items-center gap-3 max-md:justify-end">
                  <img v-if="i.coverUrl" :src="i.coverUrl" alt="" class="size-11 shrink-0 rounded-lg object-cover">
                  <span v-else class="avatar !size-11 !rounded-lg" aria-hidden="true">{{ (i.coupleNames ?? i.title).slice(0, 1).toUpperCase() }}</span>
                  <span class="text-left"><NuxtLink :to="`/dashboard/invitations/${i.id}`" class="font-bold hover:underline">{{ i.title }}</NuxtLink><span class="block text-[13px] text-muted">{{ i.coupleNames ?? 'Mempelai belum diisi' }}</span></span>
                </div>
              </td>
              <td data-label="Tanggal">{{ i.eventDate ? formatShortDateId(i.eventDate) : '—' }}</td>
              <td data-label="Template">{{ i.template.name }}</td>
              <td data-label="Status"><span :class="STATUS_BADGE[i.status]">{{ STATUS_LABEL[i.status] }}</span></td>
              <td data-label="Diperbarui">{{ formatUpdated(i.updatedAt) }}</td>
              <td data-label="Aksi">
                <span class="inline-flex flex-wrap justify-end gap-1.5">
                  <NuxtLink :to="`/dashboard/invitations/${i.id}`" class="btn btn-ghost btn-xs">Edit</NuxtLink>
                  <button class="icon-btn-plain !size-[34px]" aria-label="Salin URL publik" title="Salin URL publik" @click="actions.copyUrl(i)"><LinkIcon class="icon" aria-hidden="true" /></button>
                  <button v-if="can('invitation.create') && i.accessLevel !== 'VIEWER' && i.accessLevel !== 'GUEST_MANAGER'" class="icon-btn-plain !size-[34px]" aria-label="Duplikat" title="Duplikat" @click="duplicate(i)"><Copy class="icon" aria-hidden="true" /></button>
                  <template v-if="isOwner(i)">
                    <button v-if="i.status !== 'PUBLISHED' && can('invitation.publish')" class="btn btn-dark btn-xs" @click="run(() => actions.publish(i))">Publish</button>
                    <button v-else-if="i.status === 'PUBLISHED' && can('invitation.unpublish')" class="btn btn-ghost btn-xs" @click="run(() => actions.unpublish(i))">Unpublish</button>
                    <button v-if="can('invitation.delete')" class="icon-btn-plain !size-[34px] hover:!text-danger" aria-label="Hapus" title="Hapus" @click="run(() => actions.remove(i))"><Trash2 class="icon" aria-hidden="true" /></button>
                  </template>
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>
