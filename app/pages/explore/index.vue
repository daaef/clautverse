<script setup lang="ts">
// Discover (the Explore route): open to guests (browse and search), members get the same page with their own suggestions.
// What needs an account is gated inside the components (useAccountGate), and enforced by the API.
import type { Banner, CommunityCardData, DiscoverSection, Page, WatchPartyItem } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({
  title: 'Discover · Clautverse',
  description: 'Discover communities, watch parties and the Stars you love.',
})

// Lazy on purpose: the page opens at once and each block fills in (with a skeleton) as its data arrives, instead of
// the old page staying frozen on screen while three requests run one after another. The three requests also run in parallel.
// They also show the last copy we hold (or one warmed up in the background) straight away and refresh it quietly (useSwrFetch).
const { data: discover, status: discoverStatus, error: discoverError, refresh: reloadDiscover } = useSwrFetch<{ sections: DiscoverSection[] }>('/api/discover')
const { data: banners, status: bannerStatus } = useSwrFetch<Page<Banner>>('/api/banners')
const { data: parties, status: partyStatus } = useSwrFetch<Page<WatchPartyItem>>('/api/watch-parties', { status: 'upcoming', limit: 12 })

const partyRow = useTemplateRef<HTMLElement>('partyRow')
useDragScroll(partyRow)

const sections = computed(() => discover.value?.sections ?? [])
const popular = computed(() => sections.value.find(s => s.key === 'popular_communities')?.items ?? [])
// Members get their "For you" picks first; everyone else sees the most popular communities.
const suggested = computed(() => {
  const forYou = sections.value.find(s => s.key === 'for_you')?.items ?? []
  return (forYou.length ? forYou : popular.value).slice(0, 3)
})

// Search (communities by name). Debounced; while it is active it replaces the sections below.
const { query, term } = useDebouncedSearch()
const searching = computed(() => term.value.length >= 2)
const { data: results, status: searchStatus, error: searchError } = useFetch<Page<CommunityCardData>>('/api/communities', {
  query: { q: term, limit: 20 },
  immediate: false,
  watch: [term],
  key: 'explore-search',
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <h1 class="text-lg font-semibold text-highlighted">
      Discover
    </h1>

    <UInput
        v-model="query"
        type="search"
        icon="i-cv-discover"
        placeholder="Search Faves and Communities"
        aria-label="Search communities"
        autocomplete="off"
    />

    <template v-if="searching">
      <div v-if="searchStatus === 'pending'" class="flex flex-col gap-2" aria-busy="true" aria-live="polite">
        <USkeleton v-for="n in 3" :key="n" class="h-[68px] w-full rounded-xl" />
        <span class="sr-only">Searching…</span>
      </div>
      <UAlert
          v-else-if="searchError"
          color="error"
          variant="subtle"
          title="Search is not working right now"
          description="Check your connection and try again."
      />
      <div v-else-if="results?.items.length" class="flex flex-col gap-2">
        <CommunityRow v-for="c in results.items" :key="c.id" :community="c" />
      </div>
      <p v-else class="text-sm text-muted">
        Nothing found for “{{ term }}”. Try the name of a community or a Star.
      </p>
    </template>

    <UAlert
        v-else-if="discoverError"
        color="error"
        variant="subtle"
        title="We could not load Discover"
        description="Check your connection and try again."
        :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => reloadDiscover() }]"
    />

    <template v-else>
      <USkeleton v-if="bannerStatus === 'pending' && !banners" class="aspect-16/10 w-full rounded-xl" />
      <HeroCarousel v-else :banners="banners?.items ?? []" />

      <div v-if="partyStatus === 'pending' && !parties" class="flex gap-4" aria-hidden="true">
        <div v-for="n in 4" :key="n" class="flex w-20 shrink-0 flex-col items-center gap-1.5">
          <USkeleton class="size-16 rounded-full" />
          <USkeleton class="h-3 w-14" />
        </div>
      </div>
      <section v-else-if="parties?.items.length" aria-labelledby="ex-parties">
        <h2 id="ex-parties" class="mb-3 text-sm font-semibold text-highlighted">
          Watch Parties
        </h2>
        <div ref="partyRow" class="-mx-4 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <WatchPartyBubble v-for="p in parties.items" :key="p.id" :party="p" />
        </div>
      </section>

      <section v-if="suggested.length" aria-labelledby="ex-suggested">
        <div class="mb-3 flex items-center justify-between">
          <h2 id="ex-suggested" class="text-sm font-semibold text-highlighted">
            Suggested Communities
          </h2>
          <ULink to="/explore/suggested" class="text-xs text-muted hover:text-highlighted">
            See All
          </ULink>
        </div>
        <div class="flex flex-col gap-2">
          <CommunityRow v-for="c in suggested" :key="c.id" :community="c" />
        </div>
      </section>

      <div v-if="discoverStatus === 'pending' && !discover" class="flex flex-col gap-2" aria-busy="true">
        <USkeleton v-for="n in 3" :key="n" class="h-[68px] w-full rounded-xl" />
      </div>

      <p v-else-if="!suggested.length && !popular.length" class="text-sm text-muted">
        No communities yet. Check back soon.
      </p>

      <section v-if="popular.length" aria-labelledby="ex-popular">
        <h2 id="ex-popular" class="mb-3 text-sm font-semibold text-highlighted">
          Explore Popular Communities
        </h2>
        <div class="grid grid-cols-2 gap-3">
          <CommunityCard v-for="c in popular" :key="c.id" :community="c" />
        </div>
      </section>
    </template>
  </div>
</template>
