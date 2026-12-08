<script setup lang="ts">
import { toInstant } from '#shared/utils/datetime'
import type { RenderPayload } from '#shared/types/render'

const props = defineProps<{ payload: RenderPayload }>()
const route = useRoute()
const { public: { siteUrl } } = useRuntimeConfig()
const origin = siteUrl.replace(/\/$/, '')
const d = computed(() => props.payload.data)
const first = computed(() => d.value.events[0] ?? null)
const abs = (u: string) => (u.startsWith('/') ? `${origin}${u}` : u)
const cover = computed(() => d.value.gallery.find((g) => g.isCover) ?? d.value.gallery[0])

const title = computed(() => `Undangan Pernikahan ${d.value.coupleNames}`)
const description = computed(() => {
  const when = first.value ? ` pada ${formatDateId(first.value.date)}` : ''
  const where = first.value ? ` di ${first.value.venueName}` : ''
  return `Kami mengundang Anda untuk hadir di pernikahan ${d.value.coupleNames}${when}${where}.`
})
// OG selalu generik: pratinjau tautan (WhatsApp dll.) di-cache pihak ketiga, jadi nama tamu tidak boleh ikut.
const ogImage = computed(() => (cover.value && !cover.value.url.startsWith('data:') ? abs(cover.value.url) : `${origin}/og-default.png`))
const canonical = computed(() => `${origin}/i/${d.value.slug}`)

useSeoMeta({
  title, description, ogTitle: title, ogDescription: description, ogType: 'website', ogUrl: canonical, ogImage, ogLocale: 'id_ID', ogSiteName: 'Helora Invite',
  twitterCard: 'summary_large_image', twitterTitle: title, twitterDescription: description, twitterImage: ogImage,
  // URL berisi token tamu tidak boleh terindeks mesin pencari.
  robots: computed(() => (route.query.to ? 'noindex, nofollow' : 'index, follow'))
})

const jsonLd = computed(() => {
  const e = first.value
  if (!e) return null
  const start = toInstant(e.date, e.startTime, e.timezone)
  return {
    '@context': 'https://schema.org', '@type': 'Event', name: `${e.name} ${d.value.coupleNames}`,
    startDate: start.toISOString(), ...(e.endTime ? { endDate: toInstant(e.date, e.endTime, e.timezone).toISOString() } : {}),
    eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: e.venueName, address: e.address }, description: description.value, image: ogImage.value, url: canonical.value
  }
})
useHead({
  link: [{ rel: 'canonical', href: canonical }],
  script: computed(() => (jsonLd.value
    // "<" di-escape agar teks pengguna tidak bisa menutup tag <script>.
    ? [{ type: 'application/ld+json', innerHTML: JSON.stringify(jsonLd.value).replace(/</g, '\\u003c') }]
    : []))
})

// Tandai tamu "Dibuka" dari browser (bukan saat SSR) agar bot pratinjau tautan tidak ikut menandai.
onMounted(() => {
  const token = d.value.guestToken
  if (token) $fetch(`/api/public/invitations/${d.value.slug}/opened`, { method: 'POST', body: { token } }).catch(() => undefined)
})
</script>

<template>
  <InvitationRenderer :renderer="payload.renderer" :config="payload.config" :data="payload.data" fullscreen />
</template>
