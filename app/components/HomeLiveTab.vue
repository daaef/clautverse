<script setup lang="ts">
// Home > Live Watch: watch parties that are on right now in the communities the fan joined. We never host the stream:
// each card opens the host's own link (a match, a show) in a new tab. The "+" (adding a live watch) is not built yet.
import type { CommunityCardData, Page, WatchPartyItem } from '~/types/explore'

const gate = useAccountGate()
const addOpen = ref(false)
// The communities the fan can add a live watch to (loaded the first time the pop-up opens).
const { data: mine, execute: loadMine } = useFetch<Page<{ community: CommunityCardData }>>('/api/me/memberships', { query: { limit: 50 }, immediate: false, watch: false, key: 'home-live-communities' })
const communities = computed(() => mine.value?.items.map(m => m.community) ?? [])
watch(addOpen, (value) => { if (value && !mine.value) void loadMine() })
const { query } = useDebouncedSearch()
const { data, status, error, refresh } = useFetch<Page<WatchPartyItem>>('/api/watch-parties', {
  query: { mine: true, status: 'upcoming', limit: 30 }, lazy: true, key: 'home-live-watch',
})
const live = computed(() => (data.value?.items ?? []).filter(p => p.status === 'live'))
const shown = computed(() => {
  const q = query.value.trim().toLowerCase()
  return q ? live.value.filter(p => p.title.toLowerCase().includes(q) || p.community.name.toLowerCase().includes(q)) : live.value
})
</script>

<template>
  <div class="flex flex-col gap-5">
    <UInput v-model="query" type="search" icon="i-cv-discover" placeholder="Search Live Communities" aria-label="Search live watches" autocomplete="off" />

    <div v-if="status === 'pending' && !data" class="flex flex-col gap-3" aria-busy="true">
      <USkeleton v-for="n in 2" :key="n" class="aspect-video w-full rounded-xl" />
    </div>
    <UAlert
        v-else-if="error"
        color="error"
        variant="subtle"
        title="We could not load live watches"
        description="Check your connection and try again."
        :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => refresh() }]"
    />
    <template v-else>
      <section v-if="shown.length" aria-labelledby="live-now" class="flex flex-col gap-3">
        <h2 id="live-now" class="text-sm font-semibold text-highlighted">
          Ongoing LIVE
        </h2>
        <LiveWatchCard v-for="p in shown" :key="p.id" :party="p" :image="p.community.coverUrl ?? p.community.imageUrl" :community-name="p.community.name" :heading="false" />
      </section>

      <div class="flex flex-col items-center gap-2 py-6 text-center">
        <UIcon name="i-lucide-radio" class="size-10 text-muted" aria-hidden="true" />
        <p class="font-semibold text-highlighted">
          {{ live.length ? 'You\'re all caught up!' : 'No Live Watches Now' }}
        </p>
        <p class="max-w-xs text-sm text-muted">
          {{ live.length
            ? 'You\'ve seen everything that\'s live for now. Join more communities to find new Live Watches.'
            : 'Start a Live Watch from a community you belong to, or join more communities to discover new ones.' }}
        </p>
        <UButton to="/explore" label="Explore more communities" color="neutral" variant="outline" class="mt-2" />
      </div>
    </template>

    <UButton
        icon="i-lucide-plus"
        variant="brand"
        class="fixed right-4 bottom-24 size-12 justify-center rounded-full p-0 lg:right-8 lg:bottom-8 lg:size-12 lg:px-0"
        aria-label="Add a live watch"
        @click="gate.run(() => { addOpen = true })"
    />
    <AddLiveWatchModal v-model:open="addOpen" :communities="communities" @added="refresh()" />
  </div>
</template>
