<script setup lang="ts">
defineProps<{ compact?: boolean; dark?: boolean }>()
const { public: { appName } } = useRuntimeConfig()
</script>

<template>
  <span class="logo">
    <span class="logo-mark" aria-hidden="true">H</span>
    <span :class="{ 'max-sm:hidden': compact }">{{ appName }}</span>
  </span>
</template>
