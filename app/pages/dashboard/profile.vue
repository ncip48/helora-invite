<script setup lang="ts">
import { updateProfileSchema, changePasswordSchema } from '#shared/schemas/auth'

definePageMeta({ layout: 'dashboard' })
useHead({ title: 'Profil' })

const { user } = useAuth()
const toast = useToast()

const name = ref(user.value?.name ?? '')
const nameErrors = ref<Record<string, string>>({})
const savingName = ref(false)
async function saveProfile() {
  const parsed = updateProfileSchema.safeParse({ name: name.value })
  nameErrors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) return
  savingName.value = true
  try {
    user.value = await $fetch('/api/auth/profile', { method: 'PATCH', body: parsed.data })
    toast.show('Profil diperbarui.')
  } catch (e) { nameErrors.value = { name: apiError(e).message } } finally { savingName.value = false }
}

const pw = reactive({ currentPassword: '', newPassword: '' })
const pwErrors = ref<Record<string, string>>({})
const savingPw = ref(false)
async function savePassword() {
  const parsed = changePasswordSchema.safeParse(pw)
  pwErrors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) return
  savingPw.value = true
  try {
    await $fetch('/api/auth/change-password', { method: 'POST', body: parsed.data })
    pw.currentPassword = pw.newPassword = ''
    toast.show('Password diperbarui. Sesi di perangkat lain dikeluarkan.')
  } catch (e) {
    const err = apiError(e)
    pwErrors.value = Object.keys(err.fieldErrors).length ? err.fieldErrors : { currentPassword: err.message }
  } finally { savingPw.value = false }
}
</script>

<template>
  <div class="content">
    <p class="crumb">Akun</p>
    <h1 class="page-title">Profil</h1>

    <section class="card card-pad mt-8 grid max-w-lg gap-4" aria-labelledby="p-info">
      <h2 id="p-info" class="text-lg font-extrabold">Informasi akun</h2>
      <FormsFormField label="Email" for="p-email" hint="Email tidak dapat diubah sendiri."><input id="p-email"
          class="input" :value="user?.email" disabled></FormsFormField>
      <FormsFormField label="Nama" for="p-name" :error="nameErrors.name"><input id="p-name" v-model="name" class="input"
          autocomplete="name" :aria-invalid="nameErrors.name ? true : undefined"></FormsFormField>
      <div class="flex flex-wrap gap-2"><span v-for="r in user?.roles" :key="r.id" class="badge">{{ r.name }}</span>
      </div>
      <button class="btn btn-primary btn-sm justify-self-start" :disabled="savingName"
        @click="saveProfile">Simpan</button>
    </section>

    <section class="card card-pad mt-6 grid max-w-lg gap-4" aria-labelledby="p-pw">
      <h2 id="p-pw" class="text-lg font-extrabold">Ganti password</h2>
      <FormsFormField label="Password saat ini" for="cur" :error="pwErrors.currentPassword">
        <FormsFormPasswordInput id="cur" v-model="pw.currentPassword" autocomplete="current-password"
          :invalid="!!pwErrors.currentPassword" />
      </FormsFormField>
      <FormsFormField label="Password baru" for="new" :error="pwErrors.newPassword"
        hint="Minimal 8 karakter, mengandung huruf dan angka.">
        <FormsFormPasswordInput id="new" v-model="pw.newPassword" autocomplete="new-password"
          :invalid="!!pwErrors.newPassword" />
      </FormsFormField>
      <button class="btn btn-dark btn-sm justify-self-start" :disabled="savingPw" @click="savePassword">Perbarui
        password</button>
    </section>
  </div>
</template>
