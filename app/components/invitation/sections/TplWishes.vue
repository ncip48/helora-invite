<script setup lang="ts">
import { wishSubmitSchema } from '#shared/schemas/guest'
import type { InvitationRenderData } from '#shared/types/render'

interface Wish { id: string; name: string; message: string; createdAt: string }
const props = defineProps<{ data: InvitationRenderData; preview?: boolean }>()
const base = computed(() => `/api/public/invitations/${props.data.slug}/wishes`)

const wishes = ref<Wish[]>([])
const nextCursor = ref<string | null>(null)
const loading = ref(false)
const loadError = ref(false)

async function load(more = false) {
  if (props.preview) return
  loading.value = true; loadError.value = false
  try {
    const r = await $fetch<{ items: Wish[]; nextCursor: string | null }>(base.value, { query: more && nextCursor.value ? { cursor: nextCursor.value } : {} })
    wishes.value = more ? [...wishes.value, ...r.items] : r.items
    nextCursor.value = r.nextCursor
  } catch { loadError.value = true } finally { loading.value = false }
}
onMounted(() => load())

const form = reactive({ name: props.data.guestName ?? '', message: '', website: '' })
const errors = ref<Record<string, string>>({})
const formError = ref('')
const pending = ref(false)
const sent = ref(false)

async function submit() {
  formError.value = ''; sent.value = false
  if (props.preview) return
  const parsed = wishSubmitSchema.safeParse({ ...form, guestToken: props.data.guestToken ?? undefined })
  errors.value = parsed.success ? {} : zodFieldErrors(parsed.error)
  if (!parsed.success) return
  pending.value = true
  try {
    await $fetch(base.value, { method: 'POST', body: parsed.data })
    form.message = ''; sent.value = true
    await load()
  } catch (e) {
    const a = apiError(e); errors.value = a.fieldErrors; formError.value = Object.keys(a.fieldErrors).length ? '' : a.message
  } finally { pending.value = false }
}
const fmt = (iso: string) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium' }).format(new Date(iso))
</script>

<template>
  <section class="tpl-section" aria-labelledby="tpl-wishes-h">
    <p class="tpl-eyebrow">Doa & harapan</p>
    <h2 id="tpl-wishes-h" class="tpl-title">Ucapan</h2>

    <form class="tpl-form" novalidate @submit.prevent="submit">
      <p v-if="preview" class="tpl-notice">Pratinjau: ucapan tamu muncul di sini setelah undangan dipublikasikan.</p>
      <p v-if="formError" class="tpl-error" role="alert">{{ formError }}</p>
      <p v-if="sent" class="tpl-notice" role="status">Terima kasih atas ucapan dan doanya.</p>
      <div class="tpl-hp" aria-hidden="true"><label>Website <input v-model="form.website" tabindex="-1" autocomplete="off"></label></div>
      <div>
        <label class="tpl-label" for="wish-name">Nama</label>
        <input id="wish-name" v-model="form.name" class="tpl-input" maxlength="60" autocomplete="name" :aria-invalid="errors.name ? true : undefined">
        <p v-if="errors.name" class="tpl-error mt-1" role="alert">{{ errors.name }}</p>
      </div>
      <div>
        <label class="tpl-label" for="wish-msg">Ucapan & doa</label>
        <textarea id="wish-msg" v-model="form.message" class="tpl-input min-h-28" maxlength="500" :aria-invalid="errors.message ? true : undefined" />
        <p class="tpl-muted mt-1 text-xs">{{ form.message.length }}/500</p>
        <p v-if="errors.message" class="tpl-error" role="alert">{{ errors.message }}</p>
      </div>
      <button type="submit" class="tpl-btn justify-self-start" :disabled="pending || preview">{{ pending ? 'Mengirim…' : 'Kirim ucapan' }}</button>
    </form>

    <ul v-if="wishes.length" class="mt-10" aria-label="Daftar ucapan">
      <li v-for="w in wishes" :key="w.id" class="tpl-wish">
        <p class="tpl-heading text-lg text-[var(--tpl-primary)]">{{ w.name }}</p>
        <p class="tpl-muted text-xs">{{ fmt(w.createdAt) }}</p>
        <p class="mt-2 whitespace-pre-line break-words">{{ w.message }}</p>
      </li>
    </ul>
    <p v-else-if="!preview && !loading && !loadError" class="tpl-muted mt-10">Jadilah yang pertama memberikan ucapan.</p>
    <p v-if="loadError" class="tpl-error mt-6" role="alert">Ucapan gagal dimuat. <button type="button" class="underline" @click="load()">Coba lagi</button></p>
    <button v-if="nextCursor" type="button" class="tpl-btn-ghost mt-6" :disabled="loading" @click="load(true)">Muat lebih banyak</button>
  </section>
</template>
