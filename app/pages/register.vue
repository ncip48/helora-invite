<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next'
import { registerSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Daftar' })

const { user } = useAuth()
const form = reactive({ name: '', email: '', password: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)

async function submit() {
  formError.value = ''
  const parsed = registerSchema.safeParse(form)
  errors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) return
  pending.value = true
  try {
    user.value = await $fetch('/api/auth/register', { method: 'POST', body: parsed.data })
    await navigateTo('/dashboard')
  } catch (e) {
    const err = apiError(e)
    formError.value = err.message
    errors.value = err.fieldErrors
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <h2 class="page-title">Buat akun baru</h2>
  <p class="page-lead">Mulai buat undangan pernikahan digital Anda.</p>

  <form class="mt-7 grid gap-[18px]" novalidate @submit.prevent="submit">
    <div v-if="formError" class="alert alert-danger" role="alert">
      <AlertCircle class="icon mt-0.5 text-base" aria-hidden="true" /><span>{{ formError }}</span>
    </div>
    <FormsFormField label="Nama lengkap" for="name" :error="errors.name">
      <input id="name" v-model="form.name" class="input" autocomplete="name"
        :aria-invalid="errors.name ? true : undefined">
    </FormsFormField>
    <FormsFormField label="Email" for="email" :error="errors.email">
      <input id="email" v-model="form.email" class="input" type="email" autocomplete="username"
        :aria-invalid="errors.email ? true : undefined">
    </FormsFormField>
    <FormsFormField label="Password" for="password" :error="errors.password"
      hint="Minimal 8 karakter, mengandung huruf dan angka.">
      <FormsFormPasswordInput id="password" v-model="form.password" autocomplete="new-password"
        :invalid="!!errors.password" />
    </FormsFormField>
    <button class="btn btn-primary btn-block" type="submit" :disabled="pending">
      <span v-if="pending" class="spinner" aria-hidden="true" />{{ pending ? 'Memproses…' : 'Daftar' }}
    </button>
  </form>
  <p class="mt-7 text-sm text-muted">Sudah punya akun? <NuxtLink to="/login" class="link">Masuk</NuxtLink>
  </p>
</template>
