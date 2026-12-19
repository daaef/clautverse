<script setup lang="ts">
// Right rail on wide screens (Instagram-style): a sign-up card for guests, suggested communities for members.
import type { DiscoverSection } from '~/types/explore'

const session = useSession()
const { data } = await useFetch<{ sections: DiscoverSection[] }>('/api/discover', { key: 'rail-discover' })
const suggested = computed(() => {
  const sections = data.value?.sections ?? []
  const forYou = sections.find(s => s.key === 'for_you')?.items ?? []
  return (forYou.length ? forYou : sections.find(s => s.key === 'popular_communities')?.items ?? []).slice(0, 5)
})
</script>

<template>
  <div class="flex flex-col gap-6">
    <section v-if="!session" class="rounded-xl bg-elevated p-4 ring ring-default">
      <h2 class="font-semibold text-highlighted">
        Join Clautverse
      </h2>
      <p class="mt-1 text-sm text-muted">
        Find your people and unlock exclusive access.
      </p>
      <div class="mt-3 flex flex-col gap-2">
        <UButton to="/auth/sign-up" label="Create an Account" size="md" block />
        <UButton to="/auth/sign-in" label="Sign in" size="md" color="neutral" variant="outline" block />
      </div>
    </section>

    <section v-if="suggested.length" aria-labelledby="rail-suggested">
      <h2 id="rail-suggested" class="mb-3 text-sm font-semibold text-highlighted">
        Suggested communities
      </h2>
      <div class="flex flex-col gap-2">
        <CommunityRow v-for="c in suggested" :key="c.id" :community="c" />
      </div>
    </section>
  </div>
</template>
