<script setup lang="ts">
// "New Badge Unlocked": shown when a fan joins (the Lurker badge) or reaches a new tier. Blur and fade come from the shared modal overlay.
import { TIERS } from '~~/shared/utils/tiers'

const props = defineProps<{ tierKey: string, communitySlug: string, joined?: boolean, earnedAt?: string | null }>()
const open = defineModel<boolean>('open', { default: false })
const tier = computed(() => TIERS.find(t => t.key === props.tierKey) ?? TIERS[0])
const date = computed(() => (props.earnedAt ? new Date(props.earnedAt) : new Date()).toLocaleDateString('en', { day: 'numeric', month: 'short', year: 'numeric' }).toUpperCase())
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="relative flex flex-col items-center gap-3 p-8 text-center">
        <ConfettiBurst />
        <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="Close" class="absolute top-3 right-3" @click="open = false" />
        <img :src="tier.art" :alt="`${tier.name} badge`" width="112" height="112" class="cv-hop size-28 object-contain">
        <h2 class="text-xl font-semibold text-highlighted">
          New Badge Unlocked
        </h2>
        <p class="text-xs tracking-wide text-muted uppercase">
          {{ tier.name }} badge earned: {{ date }}
        </p>
        <p class="text-sm text-muted">
          {{ joined ? 'You earned this badge for joining the community.' : `You reached ${tier.name}. ${tier.blurb}` }}
        </p>
        <template v-if="joined">
          <UButton label="Ok" variant="brand" block class="mt-2" @click="open = false" />
        </template>
        <template v-else>
          <UButton :to="`/communities/${communitySlug}/me`" label="View Badge" variant="brand" block class="mt-2" @click="open = false" />
          <UButton label="Back to Community" color="neutral" variant="link" @click="open = false" />
        </template>
      </div>
    </template>
  </UModal>
</template>
