<script setup lang="ts">
// "Filter by" on Home: pick a community and/or a day, then apply. One pop-up with a menu and two sub-views, as in
// the design. Edits stay here until "Filter" is pressed; closing discards them. The calendar is Nuxt UI's UCalendar.
import type { DateValue } from '@internationalized/date'
import { DateFormatter, getLocalTimeZone } from '@internationalized/date'
import type { CommunityCardData } from '~/types/explore'

export interface FeedFilter { communityId: string | null, day: DateValue | null }

const open = defineModel<boolean>('open', { default: false })
const filter = defineModel<FeedFilter>('filter', { required: true })
defineProps<{ communities: CommunityCardData[] }>()

type View = 'menu' | 'community' | 'date'
const view = ref<View>('menu')
// shallow: a date is a class instance that must stay as it is (reactive() would wrap it in readonly proxies).
const draft = shallowReactive<FeedFilter>({ communityId: null, day: null })
watch(open, (value) => {
  if (!value) return
  view.value = 'menu'
  draft.communityId = filter.value.communityId
  draft.day = filter.value.day
})

const dayFormat = new DateFormatter('en', { dateStyle: 'medium' })
const dayLabel = computed(() => draft.day ? dayFormat.format(draft.day.toDate(getLocalTimeZone())) : null)

function apply() {
  filter.value = { communityId: draft.communityId, day: draft.day }
  open.value = false
}
function clear() {
  draft.communityId = null
  draft.day = null
}
const titles: Record<View, string> = { menu: 'Filter by', community: 'My Community', date: 'Select Date' }
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="flex flex-col gap-4 p-5">
        <div class="flex items-center justify-between gap-3">
          <UButton v-if="view !== 'menu'" icon="i-cv-back" color="neutral" variant="soft" class="size-9 justify-center rounded-full p-0" aria-label="Back" @click="view = 'menu'" />
          <h2 class="flex-1 text-lg font-semibold text-highlighted">
            {{ titles[view] }}
          </h2>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="Close" @click="open = false" />
        </div>

        <template v-if="view === 'menu'">
          <ul class="divide-y divide-default">
            <li>
              <button type="button" class="flex w-full items-center gap-3 py-3 text-left text-sm" @click="view = 'community'">
                <UIcon name="i-cv-users" class="size-5" /> Community
                <span v-if="draft.communityId" class="ml-auto truncate text-xs text-muted">{{ communities.find(c => c.id === draft.communityId)?.name }}</span>
                <UIcon name="i-lucide-chevron-right" class="size-4 text-muted" :class="draft.communityId ? '' : 'ml-auto'" />
              </button>
            </li>
            <li>
              <button type="button" class="flex w-full items-center gap-3 py-3 text-left text-sm" @click="view = 'date'">
                <UIcon name="i-lucide-calendar" class="size-5" /> Date
                <span v-if="dayLabel" class="ml-auto text-xs text-muted">{{ dayLabel }}</span>
                <UIcon name="i-lucide-chevron-right" class="size-4 text-muted" :class="dayLabel ? '' : 'ml-auto'" />
              </button>
            </li>
          </ul>
          <div class="flex gap-3">
            <UButton label="Clear" color="neutral" variant="outline" block :disabled="!draft.communityId && !draft.day" @click="clear" />
            <UButton label="Filter" variant="brand" block class="h-12 lg:h-12" @click="apply" />
          </div>
        </template>

        <template v-else-if="view === 'community'">
          <p v-if="!communities.length" class="text-sm text-muted">
            Join a community first, and it will show up here.
          </p>
          <div v-else class="flex max-h-80 flex-col gap-2 overflow-y-auto">
            <ChoiceRow
                v-for="c in communities"
                :key="c.id"
                name="filter-community"
                :value="c.id"
                :selected="draft.communityId === c.id"
                @select="draft.communityId = c.id"
            >
              <UAvatar :src="c.imageUrl ?? undefined" :alt="c.name" size="lg" />
              <span class="min-w-0">
                <span class="block truncate text-sm font-semibold text-highlighted">{{ c.name }}</span>
                <span v-if="c.subtitle" class="block truncate text-xs text-muted">{{ c.subtitle }}</span>
              </span>
            </ChoiceRow>
          </div>
          <UButton label="Filter" variant="brand" block class="h-12 lg:h-12" @click="view = 'menu'" />
        </template>

        <template v-else>
          <UCalendar v-model="draft.day" color="primary" class="self-center" />
          <UButton label="Filter" variant="brand" block class="h-12 lg:h-12" @click="view = 'menu'" />
        </template>
      </div>
    </template>
  </UModal>
</template>
