<script setup lang="ts">
import type { InvitationRenderData } from '#shared/types/render'
import type { Flavor } from '~/utils/flavor'

const props = defineProps<{ data: InvitationRenderData; variant: string; flavor: Flavor }>()
const copy = computed(() => FLAVOR_COPY[props.flavor])
const side = computed(() => props.variant === 'side')
</script>

<template>
  <section class="tpl-section" aria-labelledby="tpl-couple-h">
    <p class="tpl-eyebrow">{{ copy.coupleEyebrow }}</p>
    <h2 id="tpl-couple-h" class="tpl-title">{{ copy.coupleTitle }}</h2>
    <p v-if="data.couple.introduction" class="tpl-muted mt-5 max-w-xl" :class="!side && 'mx-auto'">{{ data.couple.introduction }}</p>
    <div class="mt-12 grid gap-10" :class="side && '@2xl:grid-cols-2'">
      <InvitationSectionsTplPartner :partner="data.couple.groom" child="Putra" />
      <p v-if="copy.ampersand && !side" class="tpl-heading text-5xl italic text-[var(--tpl-accent)]" aria-hidden="true">&amp;</p>
      <InvitationSectionsTplPartner :partner="data.couple.bride" child="Putri" />
    </div>
    <blockquote v-if="data.couple.quote" class="tpl-quote mt-14 max-w-xl text-xl" :class="!side && 'mx-auto'">“{{ data.couple.quote }}”</blockquote>
  </section>
</template>
