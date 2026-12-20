<script setup lang="ts">
// "Community Watch LIVE": a watch party that is on right now. We do not host the stream: the button opens the
// host's own link (a match, a show) in a new tab, and the count is how many fans said they are going here.
import type { WatchPartyItem } from '~/types/explore'

withDefaults(defineProps<{ party: WatchPartyItem, image?: string | null, communityName?: string, heading?: boolean }>(), { heading: true, image: null, communityName: undefined })
</script>

<template>
  <section aria-labelledby="live-title" class="flex flex-col gap-3">
    <h2 v-if="heading" id="live-title" class="flex items-center gap-2 text-sm font-semibold text-highlighted">
      Community Watch <span class="rounded-md bg-error px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase">Live</span>
    </h2>
    <div class="relative overflow-hidden rounded-xl">
      <AppImage :src="image" :alt="party.title" class="aspect-video w-full" />
      <div class="absolute inset-0 bg-linear-to-t from-default/90 via-default/20 to-transparent" aria-hidden="true" />
      <div class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <div class="min-w-0">
          <p class="truncate font-semibold text-highlighted">
            {{ party.title }}
          </p>
          <p v-if="communityName" class="truncate text-xs text-muted">
            {{ communityName }}
          </p>
          <p class="mt-0.5 flex items-center gap-1 text-xs text-muted">
            <UIcon name="i-cv-profile" class="size-4" />{{ formatCount(party.rsvpCount ?? 0) }} going
          </p>
        </div>
        <UButton v-if="party.link" :to="party.link" target="_blank" rel="noopener noreferrer" label="Watch" variant="brand" size="sm" class="h-9 px-6 text-sm lg:h-9" />
      </div>
    </div>
  </section>
</template>
