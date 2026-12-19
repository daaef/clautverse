<script setup lang="ts">
// Home > Community: search for Stars and communities, who just arrived, the communities I joined, and popular ones.
import type { CommunityCardData, DiscoverSection, NewTalent, Page } from '~/types/explore'

const { query, term } = useDebouncedSearch()
const searching = computed(() => term.value.length >= 2)
const { data: results, status: searchStatus, error: searchError } = useFetch<Page<CommunityCardData>>('/api/communities', {
  query: { q: term, limit: 20 }, immediate: false, watch: [term], key: 'home-community-search',
})

const { data: discover } = useSwrFetch<{ sections: DiscoverSection[] }>('/api/discover')
const popular = computed(() => discover.value?.sections.find(s => s.key === 'popular_communities')?.items ?? [])
// "X is on Clautverse": the newest Star whose community is open.
const newcomer = computed(() => (discover.value?.sections.find(s => s.key === 'new_talents')?.items as unknown as NewTalent[] | undefined)?.find(t => t.communitySlug) ?? null)

const popularRow = useTemplateRef<HTMLElement>('popularRow')
useDragScroll(popularRow)

const { data: mine, status: mineStatus } = useFetch<Page<{ community: CommunityCardData }>>('/api/me/memberships', { query: { limit: 50 }, lazy: true, key: 'home-my-communities' })
</script>

<template>
  <div class="flex flex-col gap-6">
    <UInput v-model="query" type="search" icon="i-cv-discover" placeholder="See if your faves are on Clautverse" aria-label="Search Stars and communities" autocomplete="off" />

    <template v-if="searching">
      <div v-if="searchStatus === 'pending'" class="flex flex-col gap-2" aria-busy="true">
        <USkeleton v-for="n in 3" :key="n" class="h-[68px] w-full rounded-xl" />
      </div>
      <UAlert v-else-if="searchError" color="error" variant="subtle" title="Search is not working right now" description="Check your connection and try again." />
      <div v-else-if="results?.items.length" class="flex flex-col gap-2">
        <CommunityRow v-for="c in results.items" :key="c.id" :community="c" />
      </div>
      <p v-else class="text-sm text-muted">
        Nothing found for “{{ term }}”. Try the name of a community or a Star.
      </p>
    </template>

    <template v-else>
      <NuxtLink
          v-if="newcomer"
          :to="`/communities/${newcomer.communitySlug}`"
          class="flex items-center justify-between gap-3 overflow-hidden rounded-xl bg-error p-4 text-white"
      >
        <span class="min-w-0">
          <span class="block truncate font-semibold">{{ newcomer.name }} is on Clautverse</span>
          <span class="block text-sm opacity-90">Join the community</span>
        </span>
        <UAvatar :src="newcomer.imageUrl ?? undefined" :alt="newcomer.name" size="xl" />
      </NuxtLink>

      <section aria-labelledby="mine-title">
        <h2 id="mine-title" class="mb-3 text-sm font-semibold text-highlighted">
          My Communities
        </h2>
        <div v-if="mineStatus === 'pending' && !mine" class="flex flex-col gap-2" aria-busy="true">
          <USkeleton v-for="n in 3" :key="n" class="h-16 w-full rounded-xl" />
        </div>
        <ul v-else-if="mine?.items.length" class="flex flex-col">
          <li v-for="m in mine.items" :key="m.community.id">
            <NuxtLink :to="`/communities/${m.community.slug}`" class="flex items-center gap-3 rounded-xl px-1 py-3 hover:bg-elevated">
              <UAvatar :src="m.community.imageUrl ?? undefined" :alt="m.community.name" size="xl" />
              <span class="min-w-0 flex-1">
                <span class="flex items-center gap-1.5 font-semibold text-highlighted">
                  <span class="truncate">{{ m.community.name }}</span>
                  <UIcon v-if="m.community.verified" name="i-lucide-badge-check" class="size-4 shrink-0 text-brand-purple" />
                </span>
                <span v-if="m.community.subtitle" class="block truncate text-xs text-muted">{{ m.community.subtitle }}</span>
              </span>
              <UIcon name="i-lucide-chevron-right" class="size-5 shrink-0 text-muted" aria-hidden="true" />
            </NuxtLink>
          </li>
        </ul>
        <p v-else class="text-sm text-muted">
          You have not joined a community yet.
        </p>
      </section>

      <section v-if="popular.length" aria-labelledby="popular-title">
        <div class="mb-3 flex items-center justify-between">
          <h2 id="popular-title" class="text-sm font-semibold text-highlighted">
            Explore Popular Communities
          </h2>
          <ULink to="/explore/suggested" class="text-xs text-muted hover:text-highlighted">
            See All
          </ULink>
        </div>
        <div ref="popularRow" class="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <CommunityCard v-for="c in popular" :key="c.id" :community="c" class="w-56 shrink-0 snap-start" />
        </div>
      </section>
    </template>
  </div>
</template>
