<script setup lang="ts">
import type { RenderPartner } from '#shared/types/render'
const props = defineProps<{ partner: RenderPartner; child: 'Putra' | 'Putri' }>()
const parents = computed(() => [props.partner.fatherName, props.partner.motherName].filter(Boolean).join(' & '))
</script>

<template>
  <div>
    <div class="tpl-partner-photo">
      <img v-if="partner.photoUrl" :src="partner.photoUrl" :alt="`Foto ${partner.fullName}`" loading="lazy">
      <span v-else aria-hidden="true">{{ (partner.nickname || partner.fullName || '?').slice(0, 1).toUpperCase() }}</span>
    </div>
    <h3 class="tpl-heading mt-6 text-[1.75rem] leading-tight text-[var(--tpl-primary)]">{{ partner.fullName }}</h3>
    <p v-if="parents" class="tpl-muted mt-2 text-sm">{{ child }}<template v-if="partner.childOrder"> ke-{{ partner.childOrder }}</template> dari {{ parents }}</p>
    <a v-if="partner.instagram" :href="`https://instagram.com/${partner.instagram}`" target="_blank" rel="noopener noreferrer" class="tpl-btn-ghost mt-4">@{{ partner.instagram }}</a>
  </div>
</template>
