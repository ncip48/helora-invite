<script setup lang="ts">
import { AlertCircle } from 'lucide-vue-next'
import { loginSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'auth' })
useHead({ title: 'Masuk' })

const { login } = useAuth()
const form = reactive({ email: '', password: '', remember: false })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)

async function submit() {
  formError.value = ''
  const parsed = loginSchema.safeParse(form)
  errors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) return
  pending.value = true
  try {
    const user = await login(parsed.data)
    await navigateTo(user.activeRole ? '/dashboard' : '/select-role')
  } catch (e) {
    formError.value = apiError(e).message
  } finally {
    pending.value = false
  }
}
</script>

<template>
  <h2 class="page-title">Masuk ke akun Anda</h2>
  <p class="page-lead">Kelola undangan pernikahan digital Anda.</p>

  <form class="mt-7 grid gap-[18px]" novalidate @submit.prevent="submit">
    <div v-if="formError" class="alert alert-danger" role="alert">
      <AlertCircle class="icon mt-0.5 text-base" aria-hidden="true" />
      <span>{{ formError }}</span>
    </div>

    <FormsFormField label="Email" for="email" :error="errors.email">
      <input id="email" v-model="form.email" class="input" type="email" inputmode="email" autocomplete="username"
        placeholder="nama@email.com" :aria-invalid="errors.email ? true : undefined"
        :aria-describedby="errors.email ? 'email-error' : undefined">
    </FormsFormField>

    <FormsFormField label="Password" for="password" :error="errors.password">
      <FormsFormPasswordInput id="password" v-model="form.password" autocomplete="current-password"
        placeholder="Masukkan password" :invalid="!!errors.password" />
    </FormsFormField>

    <div class="-mt-1.5 flex items-center justify-between gap-3">
      <label class="check"><input v-model="form.remember" type="checkbox"> Ingat saya</label>
      <NuxtLink to="/forgot-password" class="link">Lupa password?</NuxtLink>
    </div>

    <button class="btn btn-primary btn-block" type="submit" :disabled="pending">
      <span v-if="pending" class="spinner" aria-hidden="true" />
      {{ pending ? 'Memproses…' : 'Masuk' }}
    </button>
  </form>

  <p class="mt-7 text-sm text-muted">Belum punya akun? <NuxtLink to="/register" class="link">Daftar sekarang</NuxtLink>
  </p>
</template>
