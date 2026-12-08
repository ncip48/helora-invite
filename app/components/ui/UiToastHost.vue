<script setup lang="ts">
const { message, visible } = useToast()
</script>

<template>
  <div class="toast" role="status" aria-live="polite" :data-show="visible">{{ message }}</div>
</template>
