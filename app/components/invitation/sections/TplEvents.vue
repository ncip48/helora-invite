<script setup lang="ts">
import { TIMEZONES } from '#shared/utils/datetime'
import type { WeddingEventDto } from '#shared/types/invitation'
defineProps<{ events: WeddingEventDto[]; variant?: string }>()
const tz = (v: string) => TIMEZONES.find((t) => t.value === v)?.label ?? ''
</script>

<template>
  <section v-if="events.length" class="tpl-section" aria-labelledby="tpl-events-h">
    <p class="tpl-eyebrow">Save the date</p>
    <h2 id="tpl-events-h" class="tpl-title">Rangkaian Acara</h2>
    <div :class="variant === 'timeline' ? 'tpl-tl' : 'mt-10 grid gap-5 @2xl:grid-cols-2'">
      <article v-for="e in events" :key="e.id" :class="variant === 'timeline' ? 'tpl-tl-item' : 'tpl-card'">
        <h3 class="tpl-heading text-2xl text-[var(--tpl-primary)]">{{ e.name }}</h3>
        <p class="mt-3 font-semibold">{{ formatDateId(e.date) }}</p>
        <p>{{ e.startTime }}<template v-if="e.endTime"> – {{ e.endTime }}</template> {{ tz(e.timezone) }}</p>
        <p class="mt-4 font-semibold">{{ e.venueName }}</p>
        <p class="tpl-muted text-sm">{{ e.address }}</p>
        <p v-if="e.description" class="tpl-muted mt-3 text-sm italic">{{ e.description }}</p>
        <a v-if="safeHttpUrl(e.mapsUrl)" :href="safeHttpUrl(e.mapsUrl)!" target="_blank" rel="noopener noreferrer" class="tpl-btn-ghost mt-5">Buka Google Maps</a>
      </article>
    </div>
  </section>
</template>
