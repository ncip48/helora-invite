<script setup lang="ts">
import { X } from 'lucide-vue-next'

const open = defineModel<boolean>({ required: true })
defineProps<{ title: string; description?: string }>()
const el = ref<HTMLDialogElement | null>(null)

watch(open, (v) => {
  if (!el.value) return
  if (v && !el.value.open) el.value.showModal()
  if (!v && el.value.open) el.value.close()
})
const onBackdrop = (e: MouseEvent) => { if (e.target === el.value) open.value = false }
</script>

<template>
  <dialog ref="el" class="dialog" @close="open = false" @click="onBackdrop">
    <div v-if="open" class="dialog-body">
      <button type="button" class="icon-btn-plain dialog-close" aria-label="Tutup" @click="open = false">
        <X class="icon" aria-hidden="true" />
      </button>
      <h2 class="dialog-title">{{ title }}</h2>
      <p v-if="description" class="page-lead">{{ description }}</p>
      <div class="mt-5"><slot /></div>
    </div>
  </dialog>
</template>
