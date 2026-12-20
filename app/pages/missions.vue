<script setup lang="ts">
// Missions across every community the fan joined: who set it, the XP, progress, the countdown and Go. The filter
// narrows by community (asked of the API) and by the day a mission ends (applied here, on what is loaded).
import { getLocalTimeZone } from '@internationalized/date'
import type { FeedFilter } from '~/components/FeedFilterModal.vue'
import type { CommunityCardData, MissionItem, Page } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Missions · Clautverse' })

const { query, term } = useDebouncedSearch()
const filter = shallowRef<FeedFilter>({ communityId: null, day: null })
const filterOpen = ref(false)
const filtered = computed(() => !!filter.value.communityId || !!filter.value.day)

const params = computed(() => ({ mine: true, status: 'active', communityId: filter.value.communityId ?? undefined, limit: 20 }))
const { items, data, status, error, refresh, cursor, loadMore, loadingMore } = usePagedFetch<MissionItem & { community: { name: string } }>('/api/missions', params, 'missions-page')

const shown = computed(() => {
  const q = term.value.toLowerCase()
  const day = filter.value.day
  const tz = getLocalTimeZone()
  return items.value.filter((m) => {
    if (q && !(`${m.title} ${m.community.name} ${m.creator?.displayName ?? ''}`.toLowerCase().includes(q))) return false
    if (day) {
      if (!m.deadline) return false
      return new Date(m.deadline).toLocaleDateString('en-CA', { timeZone: tz }) === day.toString()
    }
    return true
  })
})

const { data: mine, execute: loadMine } = useFetch<Page<{ community: CommunityCardData }>>('/api/me/memberships', { query: { limit: 50 }, immediate: false, watch: false, key: 'missions-communities' })
const communities = computed(() => mine.value?.items.map(m => m.community) ?? [])
watch(filterOpen, (value) => { if (value && !mine.value) void loadMine() })
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex items-center justify-between">
      <h1 class="text-2xl font-semibold text-highlighted">
        Missions
      </h1>
      <UChip :show="filtered" inset>
        <UButton icon="i-lucide-sliders-horizontal" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="Filter missions" @click="filterOpen = true" />
      </UChip>
    </div>

    <UInput v-model="query" type="search" icon="i-cv-discover" placeholder="Search Faves and Communities" aria-label="Search missions" autocomplete="off" />

    <div v-if="status === 'pending' && !data" class="flex flex-col gap-3" aria-busy="true">
      <USkeleton v-for="n in 3" :key="n" class="h-44 w-full rounded-xl" />
    </div>
    <UAlert
        v-else-if="error"
        color="error"
        variant="subtle"
        title="We could not load missions"
        description="Check your connection and try again."
        :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => refresh() }]"
    />
    <div v-else-if="!shown.length" class="flex flex-col items-center gap-3 py-10 text-center">
      <p class="font-semibold text-highlighted">
        {{ filtered || term ? 'No missions match' : 'No missions right now' }}
      </p>
      <p class="text-sm text-muted">
        {{ filtered || term ? 'Try another community, day or name.' : 'Missions from the communities you joined will show up here.' }}
      </p>
      <UButton v-if="!filtered && !term" to="/explore" label="Find communities" variant="brand" size="sm" class="h-9 px-6 text-sm lg:h-9" />
    </div>
    <template v-else>
      <MissionCard v-for="m in shown" :key="m.id" :mission="m" @done="refresh()" />
      <UButton v-if="cursor" label="Load more" color="neutral" variant="outline" class="self-center" :loading="loadingMore" @click="loadMore" />
    </template>

    <FeedFilterModal v-model:open="filterOpen" v-model:filter="filter" :communities="communities" />
  </div>
</template>
