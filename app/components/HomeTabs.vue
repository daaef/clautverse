<script setup lang="ts">
// Home for a signed-in, set-up fan: Feed, Community and Live Watch. The tab lives in the address (?tab=) so a reload
// or a shared link lands on the same one. Filter belongs to the feed, so it only shows there.
import type { FeedFilter } from '~/components/FeedFilterModal.vue'
import type { CommunityCardData, Page } from '~/types/explore'

const route = useRoute()
const router = useRouter()
const TABS = ['feed', 'community', 'live'] as const
const tab = computed({
  get: () => (TABS as readonly string[]).includes(String(route.query.tab)) ? String(route.query.tab) : 'feed',
  set: (value: string) => { void router.replace({ query: value === 'feed' ? {} : { tab: value } }) },
})
const items = [
  { label: 'Feed', value: 'feed' },
  { label: 'Community', value: 'community' },
  { label: 'Live Watch', value: 'live' },
]

const filter = shallowRef<FeedFilter>({ communityId: null, day: null })
const filterOpen = ref(false)
const active = computed(() => !!filter.value.communityId || !!filter.value.day)
// The Filter pop-up lists the communities I joined (loaded when it is first opened).
const { data: mine, execute: loadMine } = useFetch<Page<{ community: CommunityCardData }>>('/api/me/memberships', { query: { limit: 50 }, immediate: false, watch: false, key: 'home-filter-communities' })
const communities = computed(() => mine.value?.items.map(m => m.community) ?? [])
watch(filterOpen, (value) => { if (value && !mine.value) void loadMine() })
</script>

<template>
  <div class="flex flex-col gap-4">
    <h1 class="sr-only">
      Your Clautverse feed
    </h1>
    <div class="flex items-center justify-between gap-3">
      <UTabs v-model="tab" :items="items" :content="false" variant="link" color="neutral" class="min-w-0 flex-1" />
      <UChip v-if="tab === 'feed'" :show="active" inset>
        <UButton icon="i-lucide-sliders-horizontal" label="Filter" color="neutral" variant="ghost" size="sm" @click="filterOpen = true" />
      </UChip>
    </div>

    <HomeFeedTab v-if="tab === 'feed'" :filter="filter" />
    <HomeCommunityTab v-else-if="tab === 'community'" />
    <HomeLiveTab v-else />

    <FeedFilterModal v-model:open="filterOpen" v-model:filter="filter" :communities="communities" />
  </div>
</template>
