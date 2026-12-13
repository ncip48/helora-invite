<script setup lang="ts">
import { resetPasswordSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Reset password' })

const route = useRoute()
const password = ref('')
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)
const toast = useToast()

async function submit() {
  formError.value = ''
  const parsed = resetPasswordSchema.safeParse({ token: String(route.query.token ?? ''), password: password.value })
  errors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) { if (errors.value.token) formError.value = 'Tautan reset tidak valid.'; return }
  pending.value = true
  try {
    await $fetch('/api/auth/reset-password', { method: 'POST', body: parsed.data })
    toast.show('Password diperbarui. Silakan masuk.')
    await navigateTo('/login')
  } catch (e) {
    formError.value = apiError(e).message
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <h2 class="page-title">Buat password baru</h2>
  <form class="mt-7 grid gap-[18px]" novalidate @submit.prevent="submit">
    <div v-if="formError" class="alert alert-danger" role="alert"><span>{{ formError }}</span></div>
    <FormsFormField label="Password baru" for="password" :error="errors.password"
      hint="Minimal 8 karakter, mengandung huruf dan angka.">
      <FormsFormPasswordInput id="password" v-model="password" autocomplete="new-password"
        :invalid="!!errors.password" />
    </FormsFormField>
    <button class="btn btn-primary btn-block" type="submit" :disabled="pending">
      <span v-if="pending" class="spinner" aria-hidden="true" />Simpan password
    </button>
  </form>
</template>
