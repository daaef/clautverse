<script setup lang="ts">
// XP Earned in this community: the total, and what each point came from.
definePageMeta({ layout: 'app', rail: false })
const slug = String(useRoute().params.slug)
const { data: community } = await useSwrFetch<{ id: string, name: string }>(`/api/communities/slug/${slug}`, {}, { blocking: true })
if (!community.value) throw createError({ statusCode: 404, statusMessage: 'Community not found', fatal: true })
const { data: me, status } = await useFetch<{ xp: number, xpEntries: { amount: number, title: string, createdAt: string }[] }>(`/api/communities/${community.value.id}/me`, { lazy: true, key: `cxp-${slug}` })
useSeoMeta({ title: `XP Earned in ${community.value.name} · Clautverse` })
</script>

<template>
  <div>
    <PageHeader title="XP Earned" :back-to="`/communities/${slug}/me`" />
    <div v-if="status === 'pending' && !me" aria-busy="true">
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
