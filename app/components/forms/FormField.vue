<script setup lang="ts">
defineProps<{ label: string; for: string; error?: string; hint?: string }>()
</script>

<template>
  <div class="field">
    <label class="label" :for="$props.for">{{ label }}</label>
    <slot />
    <p v-if="hint && !error" class="hint">{{ hint }}</p>
    <p v-if="error" :id="`${$props.for}-error`" class="field-error" role="alert">{{ error }}</p>
  </div>
</template>
