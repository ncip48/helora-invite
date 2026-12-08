<script setup lang="ts">
import { Smartphone, Monitor } from 'lucide-vue-next'
const device = ref<'phone' | 'desktop'>('phone')
</script>

<template>
  <div>
    <div class="seg" role="group" aria-label="Ukuran pratinjau">
      <button type="button" class="seg-btn" :aria-pressed="device === 'phone'" @click="device = 'phone'"><Smartphone class="icon" aria-hidden="true" /> Ponsel</button>
      <button type="button" class="seg-btn" :aria-pressed="device === 'desktop'" @click="device = 'desktop'"><Monitor class="icon" aria-hidden="true" /> Desktop</button>
    </div>
    <div class="mt-4 overflow-hidden rounded-[28px] border-[1.5px] border-line bg-sand-2 p-2.5" :class="device === 'phone' ? 'mx-auto max-w-[402px]' : 'max-w-full'">
      <div data-preview-scroll class="h-[min(78vh,760px)] overflow-y-auto overscroll-contain rounded-[20px] bg-white"><slot /></div>
    </div>
  </div>
</template>
