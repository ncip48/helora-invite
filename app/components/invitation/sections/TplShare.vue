<script setup lang="ts">
import { Share2, Link as LinkIcon, MessageCircle } from 'lucide-vue-next'
import type { InvitationRenderData } from '#shared/types/render'

const props = defineProps<{ data: InvitationRenderData }>()
const toast = useToast()
const { public: { siteUrl } } = useRuntimeConfig()
// Selalu URL umum — token tamu pribadi tidak ikut terbagikan.
const url = computed(() => `${siteUrl.replace(/\/$/, '')}/i/${props.data.slug}`)
const text = computed(() => `Kami mengundang Anda ke pernikahan ${props.data.coupleNames}.`)
const canShare = ref(false)
onMounted(() => { canShare.value = typeof navigator !== 'undefined' && !!navigator.share })

async function share() {
  try { await navigator.share({ title: props.data.title, text: text.value, url: url.value }) } catch { /* dibatalkan pengguna */ }
}
async function copy() {
  try { await navigator.clipboard.writeText(url.value); toast.show('Tautan undangan disalin.') } catch { toast.show(url.value, 8000) }
}
const wa = computed(() => `https://wa.me/?text=${encodeURIComponent(`${text.value} ${url.value}`)}`)
</script>

<template>
  <section class="tpl-section !py-10" aria-labelledby="tpl-share-h">
    <p id="tpl-share-h" class="tpl-eyebrow">Bagikan undangan</p>
    <div class="tpl-share">
      <button v-if="canShare" type="button" class="tpl-btn" @click="share"><Share2 class="icon" aria-hidden="true" /> Bagikan</button>
      <a :href="wa" target="_blank" rel="noopener noreferrer" class="tpl-btn-ghost"><MessageCircle class="icon" aria-hidden="true" /> WhatsApp</a>
      <button type="button" class="tpl-btn-ghost" @click="copy"><LinkIcon class="icon" aria-hidden="true" /> Salin tautan</button>
    </div>
  </section>
</template>
