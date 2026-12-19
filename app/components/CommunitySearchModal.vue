<script setup lang="ts">
// Search inside one community. The API only returns posts the fan may read, so locked posts never match.
import type { DropItem, Page } from '~/types/explore'

const props = defineProps<{ communityId: string }>()
const open = defineModel<boolean>('open', { default: false })
const { query, term } = useDebouncedSearch()
const results = ref<DropItem[]>([])
const loading = ref(false)
const failed = ref(false)
const searched = ref(false)

watch(term, async (value) => {
  if (value.length < 2) { results.value = []; searched.value = false; return }
  loading.value = true
  failed.value = false
  try {
    results.value = (await $fetch<Page<DropItem>>(`/api/communities/${props.communityId}/drops`, { query: { q: value, limit: 20 } })).items
    searched.value = true
  }
  catch {
    failed.value = true
  }
  finally {
    loading.value = false
  }
})
watch(open, (value) => { if (!value) { query.value = ''; results.value = []; searched.value = false } })
</script>

<template>
  <UModal v-model:open="open" title="Search this community" :ui="{ content: 'max-w-md rounded-2xl' }">
    <template #body>
      <div class="flex flex-col gap-3">
        <UInput v-model="query" type="search" icon="i-cv-discover" placeholder="Search posts" aria-label="Search posts" autocomplete="off" class="w-full" />
        <div v-if="loading" class="flex flex-col gap-2" aria-busy="true">
          <USkeleton v-for="n in 2" :key="n" class="h-20 w-full rounded-xl" />
        </div>
        <p v-else-if="failed" class="text-sm text-muted">
          Search is not working right now. Try again.
        </p>
        <div v-else-if="results.length" class="flex max-h-96 flex-col gap-3 overflow-y-auto">
          <PostCard v-for="d in results" :key="d.id" :drop="d" />
        </div>
        <p v-else-if="searched" class="text-sm text-muted">
          No posts match “{{ term }}”.
        </p>
      </div>
    </template>
  </UModal>
</template>
