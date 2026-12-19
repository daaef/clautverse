<script setup lang="ts">
// Right rail on wide screens (Instagram-style): a sign-up card for guests, suggested communities for members.
import type { DiscoverSection } from '~/types/explore'

const session = useSession()
// Never awaited: this rail sits on Home, and waiting for it would hold the whole page back. It shows the copy we already
// hold (or one warmed up in the background) straight away and fills in otherwise (useSwrFetch).
const { data, status } = useSwrFetch<{ sections: DiscoverSection[] }>('/api/discover')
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

    <div v-if="session && status === 'pending' && !data" class="flex flex-col gap-2" aria-busy="true">
      <USkeleton v-for="n in 3" :key="n" class="h-[68px] w-full rounded-xl" />
    </div>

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
