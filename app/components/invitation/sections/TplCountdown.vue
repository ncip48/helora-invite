<script setup lang="ts">
const props = defineProps<{ target: Date | null; variant?: string }>()
const now = ref<number | null>(null) // diisi di client agar tidak terjadi hydration mismatch
onMounted(() => { now.value = Date.now() })
useIntervalFn(() => { now.value = Date.now() }, 1000)

const diff = computed(() => (props.target && now.value !== null ? props.target.getTime() - now.value : null))
const parts = computed(() => {
  const ms = Math.max(0, diff.value ?? 0)
  return [
    { label: 'Hari', value: Math.floor(ms / 86_400_000) },
    { label: 'Jam', value: Math.floor(ms / 3_600_000) % 24 },
    { label: 'Menit', value: Math.floor(ms / 60_000) % 60 },
    { label: 'Detik', value: Math.floor(ms / 1000) % 60 }
  ]
})
</script>

<template>
  <section v-if="target" class="tpl-section" aria-labelledby="tpl-count-h">
    <p class="tpl-eyebrow">Menuju hari bahagia</p>
    <h2 id="tpl-count-h" class="tpl-title">Hitung Mundur</h2>
    <p v-if="diff !== null && diff <= 0" class="mt-6 text-lg">Hari bahagia telah tiba. Terima kasih atas doa dan kehadiran Anda.</p>
    <div v-else-if="variant === 'inline'" class="tpl-count-inline" role="timer" aria-live="off">
      <template v-for="(p, i) in parts" :key="p.label">
        <span v-if="i" class="tpl-count-sep" aria-hidden="true">:</span>
        <span><b>{{ diff === null ? '–' : String(p.value).padStart(2, '0') }}</b><small>{{ p.label }}</small></span>
      </template>
    </div>
    <div v-else class="tpl-count" role="timer" aria-live="off">
      <div v-for="p in parts" :key="p.label" class="tpl-count-cell">
        <span class="tpl-count-num">{{ diff === null ? '–' : String(p.value).padStart(2, '0') }}</span>
        <span class="tpl-count-label">{{ p.label }}</span>
      </div>
    </div>
  </section>
</template>
