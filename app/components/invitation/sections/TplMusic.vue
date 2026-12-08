<script setup lang="ts">
import { Pause, Play } from 'lucide-vue-next'
import type { RenderMusic } from '#shared/types/render'

const props = defineProps<{ music: RenderMusic | null }>()
const audio = ref<HTMLAudioElement | null>(null)
const playing = ref(false)
const usable = computed(() => !!props.music?.enabled && /^https:\/\//i.test(props.music.audioUrl ?? ''))

async function start() {
  try { await audio.value?.play() } catch { /* diblokir browser — tamu masih bisa menekan tombol putar */ }
}
async function toggle() { if (playing.value) audio.value?.pause(); else await start() }
defineExpose({ start })
</script>

<template>
  <div v-if="usable" class="tpl-fab-wrap">
    <audio ref="audio" :src="music!.audioUrl!" :loop="music!.loop" preload="none" @play="playing = true" @pause="playing = false" />
    <button type="button" class="tpl-fab" :aria-label="playing ? 'Jeda musik' : 'Putar musik'" :aria-pressed="playing" @click="toggle">
      <Pause v-if="playing" class="icon" aria-hidden="true" /><Play v-else class="icon" aria-hidden="true" />
    </button>
  </div>
</template>
