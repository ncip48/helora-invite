<script setup lang="ts">
import type { GalleryImageDto } from '#shared/types/invitation'
defineProps<{ images: GalleryImageDto[]; variant?: string }>()
const dialog = ref<HTMLDialogElement | null>(null)
const current = ref<GalleryImageDto | null>(null)
function show(img: GalleryImageDto) { current.value = img; dialog.value?.showModal() }
const onBackdrop = (e: MouseEvent) => { if (e.target === dialog.value) dialog.value?.close() }
</script>

<template>
  <section v-if="images.length" class="tpl-section" aria-labelledby="tpl-gallery-h">
    <p class="tpl-eyebrow">Momen kami</p>
    <h2 id="tpl-gallery-h" class="tpl-title">Galeri</h2>
    <div :class="`tpl-gallery-${variant === 'masonry' || variant === 'carousel' ? variant : 'grid'}`">
      <button v-for="(img, i) in images" :key="img.id" type="button" :aria-label="`Perbesar foto ${i + 1}`" @click="show(img)">
        <img :src="img.url" :alt="img.altText ?? ''" loading="lazy">
      </button>
    </div>
    <dialog ref="dialog" class="tpl-lightbox" aria-label="Foto galeri" @click="onBackdrop">
      <img v-if="current" :src="current.url" :alt="current.altText ?? ''" class="max-h-[88vh] w-full object-contain">
    </dialog>
  </section>
</template>
