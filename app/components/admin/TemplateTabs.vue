<script setup lang="ts">
const props = defineProps<{ id: string }>()
const route = useRoute()
const items = computed(() => [
  { to: `/dashboard/admin/templates/${props.id}`, label: 'Pengaturan', exact: true },
  { to: `/dashboard/admin/templates/${props.id}/builder`, label: 'Builder desain', exact: false }
])
</script>

<template>
  <nav class="tabs" aria-label="Bagian template">
    <NuxtLink v-for="t in items" :key="t.to" :to="t.to" class="tab" :aria-selected="t.exact ? route.path === t.to : route.path.startsWith(t.to)">{{ t.label }}</NuxtLink>
  </nav>
</template>
