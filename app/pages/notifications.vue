<script setup lang="ts">
// Notifications: what happened in your communities and with your posts, newest first. Opening the page marks them read.

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Notifications · Clautverse' })

interface Note { id: string, summary: string, readAt: string | null, createdAt: string, community: { slug: string, name: string } | null }
const params = computed(() => ({ limit: 20 }))
const { items, data, status, error, refresh, cursor, loadMore, loadingMore } = usePagedFetch<Note>('/api/notifications', params, 'notifications-page')

// Mark everything read once the list is on screen, and tell the bell.
onMounted(async () => {
  try {
    await $fetch('/api/notifications/read-all', { method: 'POST' })
    await refreshNuxtData('notifications-unread')
  }
  catch {
    // Not critical: they stay unread and show again next time.
  }
})

/** Where tapping a notification goes: the community it is about, when there is one. */
const hrefFor = (n: Note) => (n.community ? `/communities/${n.community.slug}` : null)
</script>

<template>
  <div>
    <PageHeader title="Notifications" back-to="/more">
      <UButton to="/settings/notifications" icon="i-lucide-settings" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="Notification settings" />
    </PageHeader>
    <div v-if="status === 'pending' && !data" class="flex flex-col gap-2" aria-busy="true">
      <USkeleton v-for="n in 4" :key="n" class="h-14 w-full rounded-xl" />
    </div>
    <UAlert v-else-if="error" color="error" variant="subtle" title="We could not load notifications" :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => refresh() }]" />
    <p v-else-if="!items.length" class="py-10 text-center text-sm text-muted">
      Nothing yet. Posts, missions and watch parties in your communities will show up here.
    </p>
    <ul v-else class="flex flex-col gap-2">
      <li v-for="n in items" :key="n.id" class="flex items-start gap-3 rounded-xl bg-elevated p-3 ring ring-default">
        <span class="mt-1.5 size-2 shrink-0 rounded-full" :class="n.readAt ? 'bg-transparent' : 'bg-brand-purple'" aria-hidden="true" />
        <span class="min-w-0 flex-1">
          <component :is="hrefFor(n) ? 'NuxtLink' : 'span'" :to="hrefFor(n) ?? undefined" class="block text-sm text-highlighted">{{ n.summary }}</component>
          <span class="block text-xs text-muted">{{ n.community ? `${n.community.name} · ` : '' }}{{ timeAgo(n.createdAt) }}</span>
        </span>
      </li>
      <UButton v-if="cursor" label="Load more" color="neutral" variant="outline" class="mt-2 self-center" :loading="loadingMore" @click="loadMore" />
    </ul>
  </div>
</template>
