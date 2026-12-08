<script setup lang="ts">
import type { LoveStoryDto } from '#shared/types/invitation'
defineProps<{ stories: LoveStoryDto[]; variant?: string }>()
</script>

<template>
  <section v-if="stories.length" class="tpl-section" aria-labelledby="tpl-story-h">
    <p class="tpl-eyebrow">Perjalanan kami</p>
    <h2 id="tpl-story-h" class="tpl-title">Love Story</h2>
    <ol :class="variant === 'cards' ? 'mt-10 grid gap-5 @2xl:grid-cols-2' : 'tpl-tl'">
      <li v-for="s in stories" :key="s.id" :class="variant === 'cards' ? 'tpl-card text-left' : 'tpl-tl-item'">
        <img v-if="s.imageUrl" :src="s.imageUrl" :alt="s.title" loading="lazy" class="tpl-story-img">
        <p v-if="s.date" class="tpl-eyebrow !mb-1">{{ formatShortDateId(s.date) }}</p>
        <h3 class="tpl-heading text-2xl text-[var(--tpl-primary)]">{{ s.title }}</h3>
        <p class="tpl-muted mt-2 whitespace-pre-line">{{ s.description }}</p>
      </li>
    </ol>
  </section>
</template>
