<script setup lang="ts">
import type { CommunityCardData } from '~/types/explore'

const props = defineProps<{ community: CommunityCardData }>()
const { warmCommunity } = useWarm()
// Likely next page: warm it when the pointer or keyboard reaches the card.
const warmUp = () => warmCommunity(props.community)
</script>

<template>
  <article class="relative isolate flex aspect-3/4 flex-col overflow-hidden rounded-xl bg-elevated" @pointerenter="warmUp" @focusin="warmUp">
    <AppImage :src="community.coverUrl ?? community.imageUrl" :alt="community.name" class="absolute inset-0 -z-10 size-full" />
    <div class="absolute inset-0 -z-10 bg-linear-to-t from-default/90 via-transparent to-default/50" aria-hidden="true" />

    <div class="flex items-start justify-between gap-2 p-3">
      <div class="flex min-w-0 items-center gap-2">
        <UAvatar :src="community.imageUrl ?? undefined" :alt="community.name" size="md" />
        <div class="min-w-0">
          <p class="flex items-center gap-1 text-sm font-semibold text-highlighted">
            <span class="truncate">{{ community.name }}</span>
            <UIcon v-if="community.verified" name="i-lucide-badge-check" class="size-4 shrink-0 text-brand-purple" />
          </p>
          <p v-if="community.subtitle" class="truncate text-xs text-muted">
            {{ community.subtitle }}
          </p>
        </div>
      </div>
      <CommunityJoinButton :community="community" class="relative z-10 shrink-0" />
    </div>

    <div class="mt-auto p-3">
      <UButton
          :to="`/communities/${community.slug}`"
          label="Explore"
          color="neutral"
          variant="outline"
          block
          class="after:absolute after:inset-0"
      />
    </div>
  </article>
</template>
