<script setup lang="ts">
import { X } from 'lucide-vue-next'

const { options, settle } = useConfirm()
const dialog = ref<HTMLDialogElement | null>(null)

watch(options, (opts) => {
  const el = dialog.value
  if (!el) return
  if (opts && !el.open) el.showModal()
  if (!opts && el.open) el.close()
})

// Esc / klik backdrop = batal
function onCancel(e: Event) { e.preventDefault(); settle(false) }
function onBackdrop(e: MouseEvent) { if (e.target === dialog.value) settle(false) }
</script>

<template>
  <dialog ref="dialog" class="dialog" aria-labelledby="confirm-title" @cancel="onCancel" @click="onBackdrop">
    <div v-if="options" class="dialog-body">
      <button type="button" class="icon-btn-plain dialog-close" aria-label="Tutup" @click="settle(false)">
        <X class="icon" aria-hidden="true" />
      </button>
      <h2 id="confirm-title" class="dialog-title">{{ options.title }}</h2>
      <p v-if="options.description" class="page-lead">{{ options.description }}</p>
      <div class="dialog-actions">
        <button type="button" class="btn btn-ghost" @click="settle(false)">{{ options.cancelLabel ?? 'Batal' }}</button>
        <button
          type="button"
          class="btn btn-sm"
          :class="options.danger ? 'btn-danger-solid' : 'btn-primary'"
          @click="settle(true)"
        >
          {{ options.confirmLabel ?? 'Ya, lanjutkan' }}
        </button>
      </div>
    </div>
  </dialog>
</template>
