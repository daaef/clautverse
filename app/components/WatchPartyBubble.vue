<script setup lang="ts">
import type { WatchPartyItem } from '~/types/explore'

defineProps<{ party: WatchPartyItem }>()
const gate = useAccountGate()
const notify = useNotify()

// Guests are stopped by the gate; the watch party room itself is not built yet.
function open() {
  gate.run(() => notify.info('Watch parties open soon', 'The watch party room is the next piece we are building.'))
}
</script>

<template>
  <button type="button" class="flex w-20 shrink-0 flex-col items-center gap-1.5 text-center" @click="open">
    <span class="relative rounded-full bg-linear-to-br from-brand-purple to-brand-gold p-0.5">
      <UAvatar :src="party.community.imageUrl ?? undefined" :alt="party.community.name" size="3xl" class="ring-2 ring-default" />
      <UBadge
          v-if="party.status === 'live'"
          label="LIVE"
          color="error"
          size="sm"
          class="absolute inset-x-0 -bottom-1 mx-auto w-fit"
      />
    </span>
    <span class="w-full truncate text-xs font-semibold text-highlighted">{{ party.community.name }}</span>
    <span class="-mt-1 w-full truncate text-[11px] text-muted">{{ party.title }}</span>
  </button>
</template>
