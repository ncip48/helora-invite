<script setup lang="ts">
import { NAV_GROUPS } from '~/utils/navigation'

const route = useRoute()
const { can } = useAuth()
const activeInvitationId = useState<string | null>('invitation:activeId', () => null)

const groups = computed(() =>
  NAV_GROUPS
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.hidden && can(i.permission)) }))
    .filter((g) => g.items.length > 0)
)
const href = (item: (typeof NAV_GROUPS)[number]['items'][number]) => item.to({ invitationId: activeInvitationId.value })
const isActive = (to: string) => route.path === to || (to !== '/dashboard' && route.path.startsWith(`${to}/`))
</script>

<template>
  <aside class="sidebar" aria-label="Navigasi utama">
    <nav v-for="(group, index) in groups" :key="group.key">
      <div v-if="index > 0" class="sb-sep" role="separator" />
      <p class="sb-label">{{ group.label }}</p>
      <div class="sb-nav">
        <NuxtLink
          v-for="item in group.items"
          :key="item.key"
          :to="href(item)"
          class="sb-item"
          :aria-current="isActive(href(item)) ? 'page' : undefined"
        >
          <component :is="item.icon" class="icon" aria-hidden="true" />
          {{ item.label }}
        </NuxtLink>
      </div>
    </nav>
  </aside>
</template>
