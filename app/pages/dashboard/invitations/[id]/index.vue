<script setup lang="ts">
import { Check, Circle, X } from 'lucide-vue-next'
import { updateInvitationSchema } from '#shared/schemas/invitation'
import { ACCESS_LABEL } from '~/utils/format'

definePageMeta({ permission: 'invitation.view' })

const { invitation, refresh, canEdit, isOwner } = useInvitationContext()
const { can } = useAuth()
const toast = useToast()
const { confirm } = useConfirm()
const { data: templates } = await useFetch<{ id: string; name: string }[]>('/api/templates/available', { default: () => [] })

const snapshot = () => ({ title: invitation.value.title, slug: invitation.value.slug, templateId: invitation.value.templateId })
const form = reactive(snapshot())
const initial = ref(JSON.stringify(snapshot()))
const dirty = computed(() => JSON.stringify({ title: form.title, slug: form.slug, templateId: form.templateId }) !== initial.value)
useDirtyGuard(dirty)

const errors = ref<Record<string, string>>({})
const saving = ref(false)
const writable = computed(() => canEdit.value && can('invitation.update'))

async function save() {
  errors.value = {}
  const parsed = updateInvitationSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  saving.value = true
  try {
    await $fetch(`/api/invitations/${invitation.value.id}` as string, { method: 'PATCH', body: parsed.data })
    await refresh()
    initial.value = JSON.stringify(snapshot())
    toast.show('Pengaturan disimpan.')
  } catch (e) {
    const err = apiError(e)
    errors.value = Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err.message }
  } finally { saving.value = false }
}

const checklist = computed(() => [
  { label: 'Informasi mempelai', done: invitation.value.completion.couple, to: 'couple' },
  { label: 'Acara pernikahan', done: invitation.value.completion.events, to: 'events' }
])

// ---- Akses tim
interface Member { id: string; name: string; email: string; accessLevel: keyof typeof ACCESS_LABEL }
const showTeam = computed(() => isOwner.value && can('invitation.update'))
const { data: members, refresh: refreshMembers } = await useFetch<Member[]>(`/api/invitations/${invitation.value.id}/members`, { immediate: showTeam.value, default: () => [], watch: false })
const invite = reactive({ email: '', accessLevel: 'EDITOR' as 'EDITOR' | 'GUEST_MANAGER' | 'VIEWER' })
const inviteError = ref('')
async function addMember() {
  inviteError.value = ''
  try {
    await $fetch(`/api/invitations/${invitation.value.id}/members`, { method: 'POST', body: invite })
    invite.email = ''
    toast.show('Anggota ditambahkan.')
    await refreshMembers()
  } catch (e) { const err = apiError(e); inviteError.value = err.fieldErrors.email ?? err.message }
}
async function removeMember(m: Member) {
  if (!(await confirm({ title: `Keluarkan ${m.name}?`, description: 'Ia tidak lagi bisa mengakses undangan ini.', confirmLabel: 'Keluarkan', danger: true }))) return
  try { await $fetch(`/api/invitations/${invitation.value.id}/members/${m.id}`, { method: 'DELETE' }); await refreshMembers() }
  catch (e) { toast.show(apiError(e).message) }
}
</script>

<template>
  <div class="grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
    <section class="card card-pad grid content-start gap-5" aria-labelledby="settings-h">
      <div class="flex items-center justify-between gap-3">
        <h2 id="settings-h" class="text-lg font-extrabold">Pengaturan undangan</h2>
        <span v-if="dirty" class="badge badge-accent">Belum disimpan</span>
      </div>
      <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
      <FormsFormField label="Judul" for="s-title" :error="errors.title"><input id="s-title" v-model="form.title"
          class="input" :disabled="!writable" :aria-invalid="errors.title ? true : undefined"></FormsFormField>
      <FormsFormField label="Slug (alamat publik)" for="s-slug" :error="errors.slug"
        hint="Mengubah slug akan mengubah URL undangan yang sudah dibagikan.">
        <input id="s-slug" v-model="form.slug" class="input" :disabled="!writable"
          :aria-invalid="errors.slug ? true : undefined">
      </FormsFormField>
      <FormsFormField label="Template" for="s-template" :error="errors.templateId">
        <select id="s-template" v-model="form.templateId" class="input" :disabled="!writable">
          <option v-for="t in templates" :key="t.id" :value="t.id">{{ t.name }}</option>
          <option v-if="!templates.some((t) => t.id === form.templateId)" :value="form.templateId">{{
            invitation.template.name }}</option>
        </select>
      </FormsFormField>
      <button v-if="writable" class="btn btn-primary btn-sm justify-self-start" :disabled="saving || !dirty"
        @click="save">Simpan</button>
    </section>

    <div class="grid content-start gap-6">
      <section class="card card-pad" aria-labelledby="check-h">
        <h2 id="check-h" class="text-lg font-extrabold">Kelengkapan</h2>
        <p class="page-lead">Syarat sebelum undangan bisa dipublikasikan.</p>
        <ul class="mt-4 grid gap-2.5">
          <li v-for="c in checklist" :key="c.to" class="flex items-center gap-3 text-sm font-semibold">
            <Check v-if="c.done" class="icon text-lg text-success" aria-label="Lengkap" />
            <Circle v-else class="icon text-lg text-muted" aria-label="Belum lengkap" />
            <NuxtLink :to="`/dashboard/invitations/${invitation.id}/${c.to}`" class="hover:underline">{{ c.label }}
            </NuxtLink>
          </li>
        </ul>
      </section>

      <section v-if="showTeam" class="card card-pad" aria-labelledby="team-h">
        <h2 id="team-h" class="text-lg font-extrabold">Akses tim</h2>
        <p class="page-lead">Beri akses ke pengguna lain yang sudah terdaftar.</p>
        <ul class="mt-4 grid gap-2.5">
          <li v-for="m in members" :key="m.id" class="flex items-center justify-between gap-3 text-sm">
            <span class="min-w-0"><strong class="block truncate">{{ m.name }}</strong><span
                class="block truncate text-muted">{{ m.email }}</span></span>
            <span class="flex shrink-0 items-center gap-2">
              <span class="badge">{{ ACCESS_LABEL[m.accessLevel] }}</span>
              <button v-if="m.accessLevel !== 'OWNER'" class="icon-btn-plain !size-8"
                :aria-label="`Keluarkan ${m.name}`" @click="removeMember(m)">
                <X class="icon" aria-hidden="true" />
              </button>
            </span>
          </li>
        </ul>
        <form class="mt-5 grid gap-3" novalidate @submit.prevent="addMember">
          <FormsFormField label="Email pengguna" for="m-email" :error="inviteError"><input id="m-email"
              v-model="invite.email" class="input" type="email" :aria-invalid="inviteError ? true : undefined">
          </FormsFormField>
          <select v-model="invite.accessLevel" class="input" aria-label="Level akses">
            <option value="EDITOR">Editor — mengubah konten</option>
            <option value="GUEST_MANAGER">Pengelola tamu</option>
            <option value="VIEWER">Pembaca</option>
          </select>
          <button class="btn btn-dark btn-sm justify-self-start" type="submit">Tambah anggota</button>
        </form>
      </section>
    </div>
  </div>
</template>
