<script setup lang="ts">
import { rsvpSubmitSchema } from '#shared/schemas/guest'
import type { InvitationRenderData } from '#shared/types/render'

const props = defineProps<{ data: InvitationRenderData; preview?: boolean }>()
const OPTIONS = [{ v: 'ATTENDING', l: 'Hadir' }, { v: 'NOT_ATTENDING', l: 'Tidak hadir' }, { v: 'MAYBE', l: 'Masih ragu' }] as const

const form = reactive({ name: props.data.guestName ?? '', status: '' as '' | 'ATTENDING' | 'NOT_ATTENDING' | 'MAYBE', guestCount: 1, website: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)
const done = ref<'ATTENDING' | 'NOT_ATTENDING' | 'MAYBE' | null>(null)

async function submit() {
  formError.value = ''
  if (props.preview) return
  const parsed = rsvpSubmitSchema.safeParse({ ...form, guestToken: props.data.guestToken ?? undefined })
  errors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) return
  pending.value = true
  try {
    await $fetch(`/api/public/invitations/${props.data.slug}/rsvp`, { method: 'POST', body: parsed.data })
    done.value = parsed.data.status
  } catch (e) {
    const a = apiError(e)
    errors.value = a.fieldErrors
    formError.value = Object.keys(a.fieldErrors).length ? '' : a.message
  } finally { pending.value = false }
}
</script>

<template>
  <section class="tpl-section" aria-labelledby="tpl-rsvp-h">
    <p class="tpl-eyebrow">Konfirmasi</p>
    <h2 id="tpl-rsvp-h" class="tpl-title">RSVP</h2>
    <p class="tpl-muted mt-4">Mohon konfirmasi kehadiran Anda agar kami dapat mempersiapkan segalanya dengan baik.</p>

    <div v-if="done" class="tpl-notice mt-8" role="status">
      {{ done === 'ATTENDING' ? 'Terima kasih! Kami menantikan kehadiran Anda.' : done === 'NOT_ATTENDING' ? 'Terima kasih sudah memberi kabar. Doa Anda sangat berarti bagi kami.' : 'Terima kasih. Kabari kami jika rencana Anda sudah pasti.' }}
      <button type="button" class="ml-2 underline" @click="done = null">Ubah jawaban</button>
    </div>
    <form v-else class="tpl-form" novalidate @submit.prevent="submit">
      <p v-if="preview" class="tpl-notice">Pratinjau: formulir aktif setelah undangan dipublikasikan.</p>
      <p v-if="formError" class="tpl-error" role="alert">{{ formError }}</p>
      <div class="tpl-hp" aria-hidden="true"><label>Website <input v-model="form.website" tabindex="-1" autocomplete="off"></label></div>
      <div>
        <label class="tpl-label" for="rsvp-name">Nama</label>
        <input id="rsvp-name" v-model="form.name" class="tpl-input" autocomplete="name" maxlength="80" :aria-invalid="errors.name ? true : undefined" :aria-describedby="errors.name ? 'rsvp-name-err' : undefined">
        <p v-if="errors.name" id="rsvp-name-err" class="tpl-error mt-1" role="alert">{{ errors.name }}</p>
      </div>
      <fieldset>
        <legend class="tpl-label">Konfirmasi kehadiran</legend>
        <div class="grid gap-2 @md:grid-cols-3">
          <label v-for="o in OPTIONS" :key="o.v" class="tpl-choice"><input v-model="form.status" type="radio" name="rsvp-status" :value="o.v"> {{ o.l }}</label>
        </div>
        <p v-if="errors.status" class="tpl-error mt-1" role="alert">{{ errors.status }}</p>
      </fieldset>
      <div v-if="form.status === 'ATTENDING'">
        <label class="tpl-label" for="rsvp-count">Jumlah yang hadir</label>
        <select id="rsvp-count" v-model.number="form.guestCount" class="tpl-input"><option v-for="n in 10" :key="n" :value="n">{{ n }} orang</option></select>
      </div>
      <button type="submit" class="tpl-btn justify-self-start" :disabled="pending || preview">{{ pending ? 'Mengirim…' : 'Kirim konfirmasi' }}</button>
    </form>
  </section>
</template>
