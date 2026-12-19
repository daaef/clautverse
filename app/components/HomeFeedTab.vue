<script setup lang="ts">
// Home > Feed: posts from the communities the fan joined, newest first, with the Filter pop-up's community and day.
import { getLocalTimeZone } from '@internationalized/date'
import type { FeedFilter } from '~/components/FeedFilterModal.vue'
import type { DropItem } from '~/types/explore'

const props = defineProps<{ filter: FeedFilter }>()

// A chosen day becomes "from the start of that day to the start of the next" (the API takes two timestamps).
const params = computed(() => {
  const day = props.filter.day
  const tz = getLocalTimeZone()
  return {
    communityId: props.filter.communityId ?? undefined,
    from: day ? day.toDate(tz).toISOString() : undefined,
    to: day ? day.add({ days: 1 }).toDate(tz).toISOString() : undefined,
    limit: 10,
  }
})
const { items, data, status, error, refresh, cursor, loadMore, loadingMore } = usePagedFetch<DropItem>('/api/feed', params, 'home-feed')
const filtered = computed(() => !!props.filter.communityId || !!props.filter.day)

// Load the next page as the end of the list comes into view; the button is the fallback for older browsers.
const sentinel = useTemplateRef<HTMLElement>('sentinel')
onMounted(() => {
  if (typeof IntersectionObserver !== 'function') return
  const observer = new IntersectionObserver(([entry]) => { if (entry?.isIntersecting) void loadMore() }, { rootMargin: '300px' })
  watchEffect(() => {
    observer.disconnect()
    if (sentinel.value) observer.observe(sentinel.value)
  })
  onBeforeUnmount(() => observer.disconnect())
})
</script>

<template>
  <div class="flex flex-col gap-3">
    <div v-if="status === 'pending' && !data" class="flex flex-col gap-3" aria-busy="true">
      <USkeleton v-for="n in 3" :key="n" class="h-40 w-full rounded-xl" />
    </div>
    <UAlert
        v-else-if="error"
        color="error"
        variant="subtle"
        title="We could not load your feed"
        description="Check your connection and try again."
        :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => refresh() }]"
    />
    <div v-else-if="!items.length" class="flex flex-col items-center gap-3 py-10 text-center">
      <p class="font-semibold text-highlighted">
        {{ filtered ? 'No posts match this filter' : 'Your feed is empty' }}
      </p>
      <p class="text-sm text-muted">
        {{ filtered ? 'Try another community or day.' : 'Join communities and their posts will show up here.' }}
      </p>
      <UButton v-if="!filtered" to="/explore" label="Find communities" variant="brand" size="sm" class="h-9 px-6 text-sm lg:h-9" />
    </div>
    <template v-else>
      <PostCard v-for="d in items" :key="d.id" :drop="d" />
      <div ref="sentinel" class="h-1" aria-hidden="true" />
      <UButton v-if="cursor" label="Load more" color="neutral" variant="outline" class="self-center" :loading="loadingMore" @click="loadMore" />
    </template>
  </div>
</template>
