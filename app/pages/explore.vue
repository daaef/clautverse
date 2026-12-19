<script setup lang="ts">
// Explore: open to guests (browse and search), members get the same page with their own suggestions.
// What needs an account is gated inside the components (useAccountGate), and enforced by the API.
import type { Banner, CommunityCardData, DiscoverSection, Page, WatchPartyItem } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({
  title: 'Explore · Clautverse',
  description: 'Discover communities, watch parties and the Stars you love.',
})

const { data: discover } = await useFetch<{ sections: DiscoverSection[] }>('/api/discover')
const { data: banners } = await useFetch<Page<Banner>>('/api/banners')
const { data: parties } = await useFetch<Page<WatchPartyItem>>('/api/watch-parties', { query: { status: 'upcoming', limit: 12 } })

const sections = computed(() => discover.value?.sections ?? [])
const popular = computed(() => sections.value.find(s => s.key === 'popular_communities')?.items ?? [])
// Members get their "For you" picks first; everyone else sees the most popular communities.
const suggested = computed(() => {
  const forYou = sections.value.find(s => s.key === 'for_you')?.items ?? []
  return (forYou.length ? forYou : popular.value).slice(0, 3)
})

// Search (communities by name). Debounced; while it is active it replaces the sections below.
const query = ref('')
const term = ref('')
let timer: ReturnType<typeof setTimeout> | undefined
watch(query, (value) => {
  clearTimeout(timer)
  timer = setTimeout(() => { term.value = value.trim() }, 300)
})
onBeforeUnmount(() => clearTimeout(timer))
const searching = computed(() => term.value.length >= 2)
const { data: results, status: searchStatus } = useFetch<Page<CommunityCardData>>('/api/communities', {
  query: { q: term, limit: 20 },
  immediate: false,
  watch: [term],
  key: 'explore-search',
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <h1 class="text-lg font-semibold text-highlighted">
      Explore
    </h1>

    <UInput
        v-model="query"
        type="search"
        icon="i-lucide-search"
        placeholder="Search Faves and Communities"
        aria-label="Search communities"
        autocomplete="off"
    />

    <template v-if="searching">
      <p v-if="searchStatus === 'pending'" class="text-sm text-muted">
        Searching…
      </p>
      <div v-else-if="results?.items.length" class="flex flex-col gap-2">
        <CommunityRow v-for="c in results.items" :key="c.id" :community="c" />
      </div>
      <p v-else class="text-sm text-muted">
        Nothing found for “{{ term }}”. Try another name.
      </p>
    </template>

    <template v-else>
      <HeroCarousel :banners="banners?.items ?? []" />

      <section v-if="parties?.items.length" aria-labelledby="ex-parties">
        <h2 id="ex-parties" class="mb-3 text-sm font-semibold text-highlighted">
          Watch Parties
        </h2>
        <div class="-mx-4 flex gap-4 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <WatchPartyBubble v-for="p in parties.items" :key="p.id" :party="p" />
        </div>
      </section>

      <section v-if="suggested.length" aria-labelledby="ex-suggested">
        <h2 id="ex-suggested" class="mb-3 text-sm font-semibold text-highlighted">
          Suggested Communities
        </h2>
        <div class="flex flex-col gap-2">
          <CommunityRow v-for="c in suggested" :key="c.id" :community="c" />
        </div>
      </section>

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
