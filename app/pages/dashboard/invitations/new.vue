<script setup lang="ts">
import { createInvitationSchema } from '#shared/schemas/invitation'
import { slugify } from '#shared/utils/slug'

definePageMeta({ layout: 'dashboard', permission: 'invitation.create' })
useHead({ title: 'Buat Undangan' })

interface TemplateOption { id: string; name: string; description: string | null; thumbnailUrl: string | null }
const { data: templates } = await useFetch<TemplateOption[]>('/api/templates/available')
const toast = useToast()

const form = reactive({ title: '', slug: '', templateId: templates.value?.[0]?.id ?? '' })
const slugTouched = ref(false)
const errors = ref<Record<string, string>>({})
const slugInfo = ref<{ ok: boolean; text: string } | null>(null)
const pending = ref(false)

watch(() => form.title, (t) => { if (!slugTouched.value) form.slug = slugify(t) })

async function checkSlug() {
  slugInfo.value = null
  if (!form.slug) return
  try {
    const r = await $fetch<{ available: boolean; reason: string | null }>('/api/invitations/slug-check', { query: { slug: form.slug } })
    slugInfo.value = r.available ? { ok: true, text: 'Slug tersedia.' } : { ok: false, text: r.reason ?? 'Slug sudah dipakai.' }
  } catch { /* pengecekan final tetap di server saat menyimpan */ }
}

async function submit() {
  errors.value = {}
  const parsed = createInvitationSchema.safeParse(form)
  if (!parsed.success) { errors.value = zodFieldErrors(parsed.error); return }
  pending.value = true
  try {
    const created = await $fetch<{ id: string }>('/api/invitations', { method: 'POST', body: parsed.data })
    toast.show('Undangan dibuat. Lengkapi informasi mempelai.')
    await navigateTo(`/dashboard/invitations/${created.id}/couple`)
  } catch (e) {
    const err = apiError(e)
    errors.value = Object.keys(err.fieldErrors).length ? err.fieldErrors : { form: err.message }
  } finally { pending.value = false }
}
</script>

<template>
  <div class="content">
    <p class="crumb">Workspace</p>
    <h1 class="page-title">Buat undangan</h1>
    <p class="page-lead">Mulai dengan judul dan template. Semuanya bisa diubah nanti.</p>

    <form class="card card-pad mt-8 grid max-w-xl gap-5" novalidate @submit.prevent="submit">
      <div v-if="errors.form" class="alert alert-danger" role="alert">{{ errors.form }}</div>
      <FormsFormField label="Judul undangan" for="title" :error="errors.title" hint="Contoh: Pernikahan Andika & Sarah">
        <input id="title" v-model="form.title" class="input" maxlength="120"
          :aria-invalid="errors.title ? true : undefined">
      </FormsFormField>
      <FormsFormField label="Alamat undangan (slug)" for="slug" :error="errors.slug">
        <input id="slug" v-model="form.slug" class="input" maxlength="60" autocomplete="off"
          :aria-invalid="errors.slug ? true : undefined" @input="slugTouched = true" @blur="checkSlug">
        <p class="hint">{{ useRequestURL().origin }}/i/<strong>{{ form.slug || 'alamat-anda' }}</strong></p>
        <p v-if="slugInfo" class="hint" :class="slugInfo.ok ? 'text-success' : '!text-danger'" role="status">{{
          slugInfo.text }}</p>
      </FormsFormField>
      <fieldset class="field">
        <legend class="label mb-2">Template</legend>
        <p v-if="!templates?.length" class="alert alert-info">Belum ada template yang tersedia. Hubungi
          administrator.</p>
        <div class="grid gap-3">
          <label v-for="t in templates" :key="t.id" class="role-option cursor-pointer"
            :class="form.templateId === t.id && '!border-ink'">
            <input v-model="form.templateId" type="radio" name="template" :value="t.id" class="size-[18px] accent-ink">
            <img v-if="t.thumbnailUrl" :src="t.thumbnailUrl" alt="" class="size-14 shrink-0 rounded-lg object-cover">
            <span class="flex-1"><span class="role-option-name">{{ t.name }}</span><span class="role-option-desc">{{
              t.description }}</span></span>
          </label>
        </div>
        <p v-if="errors.templateId" class="field-error" role="alert">{{ errors.templateId }}</p>
      </fieldset>
      <button class="btn btn-primary btn-sm justify-self-start" type="submit" :disabled="pending || !templates?.length">
        <span v-if="pending" class="spinner" aria-hidden="true" />Buat undangan
      </button>
    </form>
  </div>
</template>
