<script setup lang="ts">
import { forgotPasswordSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Lupa password' })

const email = ref('')
const error = ref('')
const sent = ref(false)
const pending = ref(false)

async function submit() {
  const parsed = forgotPasswordSchema.safeParse({ email: email.value })
  error.value = parsed.success ? '' : zodFieldErrors(parsed.error).email ?? ''
  if (!parsed.success) return
  pending.value = true
  try {
    await $fetch('/api/auth/forgot-password', { method: 'POST', body: parsed.data })
    sent.value = true
  } catch (e) {
    error.value = apiError(e).message
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <h2 class="page-title">Lupa password</h2>
  <p class="page-lead">Masukkan email akun Anda. Jika terdaftar, kami kirimkan tautan untuk membuat password baru.</p>

  <div v-if="sent" class="alert alert-info mt-7" role="status">Jika email terdaftar, tautan reset sudah dikirim. Tautan
    berlaku 1 jam.</div>
  <form v-else class="mt-7 grid gap-[18px]" novalidate @submit.prevent="submit">
    <FormsFormField label="Email" for="email" :error="error">
      <input id="email" v-model="email" class="input" type="email" autocomplete="username"
        :aria-invalid="error ? true : undefined">
    </FormsFormField>
    <button class="btn btn-primary btn-block" type="submit" :disabled="pending">
      <span v-if="pending" class="spinner" aria-hidden="true" />Kirim tautan reset
    </button>
  </form>
  <p class="mt-7 text-sm">
    <NuxtLink to="/login" class="link">Kembali ke halaman masuk</NuxtLink>
  </p>
</template>
