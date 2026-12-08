<script setup lang="ts">
import { Eye, EyeOff } from 'lucide-vue-next'

const model = defineModel<string>({ required: true })
defineProps<{ id: string; autocomplete?: string; placeholder?: string; invalid?: boolean }>()
const visible = ref(false)
</script>

<template>
  <div class="input-wrap">
    <input
      :id="id"
      v-model="model"
      class="input input-action"
      :type="visible ? 'text' : 'password'"
      :autocomplete="autocomplete"
      :placeholder="placeholder"
      :aria-invalid="invalid || undefined"
      :aria-describedby="invalid ? `${id}-error` : undefined"
    >
    <button
      type="button"
      class="input-addon"
      :aria-label="visible ? 'Sembunyikan password' : 'Tampilkan password'"
      :aria-pressed="visible"
      @click="visible = !visible"
    >
      <EyeOff v-if="visible" class="icon" aria-hidden="true" />
      <Eye v-else class="icon" aria-hidden="true" />
    </button>
  </div>
</template>
