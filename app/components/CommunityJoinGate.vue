<script setup lang="ts">
import type { CommunityCardData } from '~/types/explore'

defineProps<{ community: CommunityCardData }>()
const { join } = useJoinCommunity()
</script>

<template>
  <section class="rounded-xl bg-elevated p-5 text-center ring ring-default">
    <h2 class="font-semibold text-highlighted">
      Join the Community to See More Posts
    </h2>
    <p class="mt-1 text-sm text-muted">
      Join the community to see more posts, share your thoughts, and connect with fellow fans.
    </p>
    <UButton label="Join the community" color="neutral" variant="outline" block class="mt-4" @click="join(community)" />
  </section>
</template>
