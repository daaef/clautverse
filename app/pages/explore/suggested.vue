<script setup lang="ts">
// "Suggested Communities" (See All): every community, most popular first, with search and a category filter.
// Open to guests like Discover; joining is gated inside the rows.
import type { CommunityCardData, Page } from '~/types/explore'
import type { OnboardingCategory } from '~/types/onboarding'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Suggested Communities · Clautverse', description: 'Communities picked for you on Clautverse.' })

const { query, term } = useDebouncedSearch()
const categoryId = ref<string | null>(null)
const filterOpen = ref(false)
const { data: categories } = useFetch<{ items: OnboardingCategory[] }>('/api/categories', { lazy: true })

const PAGE = 15
const params = computed(() => ({
  q: term.value.length >= 2 ? term.value : undefined,
  categoryId: categoryId.value ?? undefined,
  limit: PAGE,
}))
const { data, status, error, refresh } = useFetch<Page<CommunityCardData>>('/api/communities', { query: params, lazy: true, key: 'suggested-list' })

// More pages are added below the first; a new search or filter starts again from the top.
const more = ref<CommunityCardData[]>([])
const cursor = ref<string | null>(null)
const loadingMore = ref(false)
watch(data, (page) => {
  more.value = []
  cursor.value = page?.nextCursor ?? null
}, { immediate: true })
const items = computed(() => [...(data.value?.items ?? []), ...more.value])

const notify = useNotify()
async function loadMore() {
  if (!cursor.value || loadingMore.value) return
  loadingMore.value = true
  try {
    const page = await $fetch<Page<CommunityCardData>>('/api/communities', { query: { ...params.value, cursor: cursor.value } })
    more.value.push(...page.items)
    cursor.value = page.nextCursor
  }
  catch (e) {
    notify.error('Could not load more', e)
  }
  finally {
    loadingMore.value = false
  }
}

function back() {
  if (import.meta.client && window.history.length > 1) useRouter().back()
  else navigateTo('/explore')
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <div class="flex h-10 items-center justify-between">
      <UButton icon="i-cv-back" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="Back" @click="back" />
      <h1 class="text-base font-semibold text-highlighted">
        Suggested Communities
      </h1>
      <UChip :show="!!categoryId" inset>
        <UButton icon="i-lucide-sliders-horizontal" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="Filter categories" @click="filterOpen = true" />
      </UChip>
    </div>

    <UInput v-model="query" type="search" icon="i-cv-discover" placeholder="Search Faves and Communities" aria-label="Search communities" autocomplete="off" />

    <div v-if="status === 'pending' && !data" class="flex flex-col gap-2" aria-busy="true">
      <USkeleton v-for="n in 6" :key="n" class="h-[68px] w-full rounded-xl" />
    </div>
    <UAlert
        v-else-if="error"
        color="error"
        variant="subtle"
        title="We could not load communities"
        description="Check your connection and try again."
        :actions="[{ label: 'Try again', color: 'neutral', variant: 'outline', onClick: () => refresh() }]"
    />
    <p v-else-if="!items.length" class="text-sm text-muted">
      {{ term || categoryId ? 'Nothing matches. Try another name or category.' : 'No communities yet. Check back soon.' }}
    </p>
    <div v-else class="flex flex-col gap-2">
      <CommunityRow v-for="c in items" :key="c.id" :community="c" />
      <UButton v-if="cursor" label="Load more" color="neutral" variant="outline" class="mt-2 self-center" :loading="loadingMore" @click="loadMore" />
    </div>

    <FilterCategoriesModal v-model:open="filterOpen" v-model:selected="categoryId" :categories="categories?.items ?? []" />
  </div>
</template>
