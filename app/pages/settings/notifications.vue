<script setup lang="ts">
// Notification settings (reached from the bell on the Notifications page): alerts per community (new posts and watch parties). Each switch saves as you flip it.
import type { CommunityCardData, Page } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Notification settings · Clautverse' })

const notify = useNotify()
const { data, status } = useFetch<Page<{ id: string, alertsEnabled: boolean, community: CommunityCardData }>>('/api/me/memberships', { query: { limit: 50 }, lazy: true, key: 'settings-alerts' })
const saving = ref<string | null>(null)

async function set(m: { id: string, alertsEnabled: boolean }, value: boolean) {
  const before = m.alertsEnabled
  m.alertsEnabled = value
  saving.value = m.id
  try {
    await $fetch(`/api/memberships/${m.id}`, { method: 'PATCH', body: { alertsEnabled: value } })
  }
  catch (e) {
    m.alertsEnabled = before
    notify.error('Could not change this alert', e)
  }
  finally {
    saving.value = null
  }
}
</script>

<template>
  <div>
    <PageHeader title="Notification settings" back-to="/notifications" />
    <p class="mb-4 text-sm text-muted">
      Choose which communities can alert you about new posts and watch parties.
    </p>
    <div v-if="status === 'pending' && !data" class="flex flex-col gap-2" aria-busy="true">
      <USkeleton v-for="n in 3" :key="n" class="h-16 w-full rounded-xl" />
    </div>
    <ul v-else-if="data?.items.length" class="divide-y divide-default">
      <li v-for="m in data.items" :key="m.id" class="flex items-center gap-3 py-3">
        <UAvatar :src="m.community.imageUrl ?? undefined" :alt="m.community.name" size="lg" />
        <span :id="`alert-${m.id}`" class="min-w-0 flex-1 truncate text-sm font-semibold text-highlighted">{{ m.community.name }}</span>
        <USwitch :model-value="m.alertsEnabled" :disabled="saving === m.id" :aria-labelledby="`alert-${m.id}`" @update:model-value="set(m, $event)" />
      </li>
    </ul>
    <p v-else class="text-sm text-muted">
      You have not joined a community yet.
    </p>
  </div>
</template>
