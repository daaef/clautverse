<script setup lang="ts">
// XP Earned in this community: the total, and what each point came from.
definePageMeta({ layout: 'app', rail: false })
const slug = String(useRoute().params.slug)
// Nothing is awaited: the page opens with a skeleton, finds the community (from the cache when we have it), then loads the XP.
const { data: community } = useSwrFetch<{ id: string, name: string }>(`/api/communities/slug/${slug}`)
const { data: me, status, execute } = useFetch<{ xp: number, xpEntries: { amount: number, title: string, createdAt: string }[] }>(() => `/api/communities/${community.value?.id}/me`, { immediate: false, watch: false, key: `cxp-${slug}` })
watch(community, (c) => { if (c) void execute() }, { immediate: true })
useSeoMeta({ title: () => `XP Earned${community.value ? ` in ${community.value.name}` : ''} · Clautverse` })
</script>

<template>
  <div>
    <PageHeader title="XP Earned" :back-to="`/communities/${slug}/me`" />
    <div v-if="!me && status !== 'error'" aria-busy="true">
      <USkeleton class="h-16 w-full rounded-xl" />
    </div>
    <template v-else-if="me">
      <p class="text-sm font-semibold text-highlighted">
        Points Earned
      </p>
      <p class="mt-1 text-4xl font-semibold text-highlighted">
        {{ formatCount(me.xp) }}
      </p>
      <ul v-if="me.xpEntries.length" class="mt-6 divide-y divide-default">
        <li v-for="(e, i) in me.xpEntries" :key="i" class="flex items-center justify-between gap-3 py-3 text-sm">
          <span class="min-w-0">
            <span class="block truncate text-highlighted">{{ e.title }}</span>
            <span class="block text-xs text-muted">{{ timeAgo(e.createdAt) }}</span>
          </span>
          <span class="font-semibold text-highlighted">+{{ e.amount }}XP</span>
        </li>
      </ul>
      <p v-else class="mt-6 text-sm text-muted">
        Complete missions in this community to earn points.
      </p>
    </template>
  </div>
</template>
