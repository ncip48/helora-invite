<script setup lang="ts">
import type { Component } from 'vue'
defineProps<{ title: string; text?: string; icon?: Component }>()
</script>

<template>
  <div class="empty-state">
    <div v-if="icon" class="empty-state-icon"><component :is="icon" class="icon" aria-hidden="true" /></div>
    <strong class="empty-state-title">{{ title }}</strong>
    <p v-if="text" class="empty-state-text">{{ text }}</p>
    <slot />
  </div>
</template>
