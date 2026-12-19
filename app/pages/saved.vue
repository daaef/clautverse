<script setup lang="ts">
// Saved: the posts I bookmarked, most recently saved first.
import type { DropItem } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Saved · Clautverse' })

const params = computed(() => ({ limit: 20 }))
const { items, data, status, error, refresh, cursor, loadMore, loadingMore } = usePagedFetch<DropItem>('/api/me/bookmarks', params, 'saved-page')
</script>

<template>
  <div>
    <PageHeader title="Saved" back-to="/more" />
    <div v-if="status === 'pending' && !data" class="flex flex-col gap-3" aria-busy="true">
      <USkeleton v-for="n in 3" :key="n" class="h-32 w-full rounded-xl" />
    </div>
    <UAlert v-else-if="error" color="error" variant="subtle" title="We could not load your saved posts" :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => refresh() }]" />
    <div v-else-if="!items.length" class="flex flex-col items-center gap-3 py-10 text-center">
      <UIcon name="i-cv-saved" class="size-10 text-muted" aria-hidden="true" />
      <p class="font-semibold text-highlighted">
        Nothing saved yet
      </p>
      <p class="max-w-xs text-sm text-muted">
        Tap the bookmark on a post to keep it here.
      </p>
    </div>
    <div v-else class="flex flex-col gap-3">
      <PostCard v-for="d in items" :key="d.id" :drop="d" />
      <UButton v-if="cursor" label="Load more" color="neutral" variant="outline" class="self-center" :loading="loadingMore" @click="loadMore" />
    </div>
  </div>
</template>
