<script setup lang="ts">
import type { CommunityCardData } from '~/types/explore'

const props = defineProps<{ community: CommunityCardData }>()
const { warmCommunity } = useWarm()
// Likely next page: warm it when the pointer or keyboard reaches the row.
const warmUp = () => warmCommunity(props.community)
</script>

<template>
  <!-- Stretched link: the whole row opens the community; the Join button sits above it. -->
  <div class="relative flex items-center gap-3 rounded-xl bg-elevated p-3" @pointerenter="warmUp" @focusin="warmUp">
    <UAvatar :src="community.imageUrl ?? undefined" :alt="community.name" size="xl" />
    <div class="min-w-0 flex-1">
      <NuxtLink
          :to="`/communities/${community.slug}`"
          class="flex items-center gap-1.5 font-semibold text-highlighted after:absolute after:inset-0"
      >
        <span class="truncate">{{ community.name }}</span>
        <UIcon v-if="community.verified" name="i-lucide-badge-check" class="size-4 shrink-0 text-brand-purple" />
        <span v-if="community.verified" class="sr-only">Verified</span>
      </NuxtLink>
      <p v-if="community.subtitle" class="truncate text-xs text-muted">
        {{ community.subtitle }}
      </p>
    </div>
    <CommunityJoinButton :community="community" class="relative z-10" />
  </div>
</template>
