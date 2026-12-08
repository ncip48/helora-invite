<script setup lang="ts">
import { ChevronLeft, Link as LinkIcon, ExternalLink } from 'lucide-vue-next'
import type { InvitationSummary } from '#shared/types/invitation'
import { INVITATION_CONTEXT } from '~/composables/useInvitationContext'

definePageMeta({ layout: 'dashboard', permission: 'invitation.view' })

const route = useRoute()
const id = computed(() => String(route.params.id))
const { can } = useAuth()
const actions = useInvitationActions()
const activeId = useState<string | null>('invitation:activeId')

const { data, error, refresh } = await useFetch<InvitationSummary>(() => `/api/invitations/${id.value}`, { key: `invitation-${id.value}` })
if (error.value || !data.value) throw createError({ statusCode: 404, statusMessage: 'Undangan tidak ditemukan.', fatal: true })
watchEffect(() => { activeId.value = id.value })
useHead({ title: () => data.value?.title ?? 'Undangan' })

const invitation = data as Ref<InvitationSummary>
const owner = computed(() => invitation.value.accessLevel === 'OWNER' || can('invitation.manage-all'))
provide(INVITATION_CONTEXT, {
  invitation,
  refresh: async () => { await refresh() },
  canEdit: computed(() => owner.value || invitation.value.accessLevel === 'EDITOR'),
  isOwner: owner,
  canManageGuests: computed(() => owner.value || invitation.value.accessLevel === 'GUEST_MANAGER')
})

const base = computed(() => `/dashboard/invitations/${id.value}`)
const tabs = computed(() => [
  { to: base.value, label: 'Ringkasan', show: true, exact: true },
  { to: `${base.value}/couple`, label: 'Mempelai', show: can('couple.view') },
  { to: `${base.value}/events`, label: 'Acara', show: can('event.view') },
  { to: `${base.value}/gallery`, label: 'Galeri', show: can('gallery.view') },
  { to: `${base.value}/story`, label: 'Love Story', show: can('story.view') },
  { to: `${base.value}/gifts`, label: 'Hadiah', show: can('gift.view') },
  { to: `${base.value}/music`, label: 'Musik', show: can('music.view') },
  { to: `${base.value}/guests`, label: 'Tamu', show: can('guest.view') },
  { to: `${base.value}/rsvp`, label: 'RSVP & Ucapan', show: can('rsvp.view') || can('wish.view') },
  { to: `${base.value}/preview`, label: 'Preview', show: true }
].filter((t) => t.show))
const isActive = (t: { to: string; exact?: boolean }) => (t.exact ? route.path === t.to : route.path.startsWith(t.to))

const busy = ref(false)
async function republish() {
  busy.value = true
  if (await actions.publish(invitation.value)) await refresh()
  busy.value = false
}
async function togglePublish() {
  busy.value = true
  const inv = invitation.value
  const ok = inv.status === 'PUBLISHED' ? await actions.unpublish(inv) : await actions.publish(inv)
  if (ok) await refresh()
  busy.value = false
}
</script>

<template>
  <div class="content content-wide">
    <NuxtLink to="/dashboard/invitations" class="crumb"><ChevronLeft class="icon" aria-hidden="true" /> Undangan Saya</NuxtLink>
    <div class="page-head">
      <div>
        <h1 class="page-title">{{ invitation.title }}</h1>
        <p class="page-lead flex flex-wrap items-center gap-2">
          <span :class="STATUS_BADGE[invitation.status]">{{ STATUS_LABEL[invitation.status] }}</span>
          <code>/i/{{ invitation.slug }}</code>
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <a v-if="invitation.status === 'PUBLISHED'" :href="`/i/${invitation.slug}`" target="_blank" rel="noopener" class="btn btn-ghost"><ExternalLink class="icon" aria-hidden="true" /> Buka undangan</a>
        <button class="btn btn-ghost" @click="actions.copyUrl(invitation)"><LinkIcon class="icon" aria-hidden="true" /> Salin URL</button>
        <button v-if="owner && invitation.status !== 'PUBLISHED' && can('invitation.publish')" class="btn btn-primary btn-sm" :disabled="busy" @click="togglePublish">Publish</button>
        <button v-else-if="owner && invitation.status === 'PUBLISHED' && can('invitation.unpublish')" class="btn btn-ghost" :disabled="busy" @click="togglePublish">Unpublish</button>
      </div>
    </div>

    <div v-if="invitation.pendingChanges" class="alert alert-info mt-6" role="status">
      <span class="flex-1">Ada perubahan yang belum tayang. Tamu masih melihat versi terakhir yang dipublikasikan.</span>
      <button v-if="owner && can('invitation.publish')" class="btn btn-dark btn-xs" :disabled="busy" @click="republish">Perbarui undangan tayang</button>
    </div>

    <nav class="tabs" aria-label="Bagian undangan">
      <NuxtLink v-for="t in tabs" :key="t.to" :to="t.to" class="tab" :aria-selected="isActive(t)">{{ t.label }}</NuxtLink>
    </nav>
    <div class="mt-8"><NuxtPage /></div>
  </div>
</template>
