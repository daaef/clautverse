<script setup lang="ts">
// Community home. The page opens at once and loads the community while a skeleton shows (nothing is awaited on a
// client navigation; the first load from the server still arrives complete). A community that does not exist, or a
// failure, is explained in the shared pop-up with a way back instead of a blank error page.
import type { CommunityDetail } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })

const slug = String(useRoute().params.slug)
const result = useSwrFetch<CommunityDetail>(`/api/communities/slug/${slug}`)
const { data: community, error, status, refresh } = result
// On the server (a first load, a shared link) a missing community is still a real 404 for browsers and search engines.
if (import.meta.server) {
  await result
  if (error.value || !community.value) throw createError({ statusCode: 404, statusMessage: 'Community not found', fatal: true })
}

useSeoMeta({
  title: () => community.value ? `${community.value.name} · Clautverse` : 'Community · Clautverse',
  description: () => community.value?.description ?? 'A community on Clautverse',
  ogImage: () => community.value?.coverUrl ?? community.value?.imageUrl ?? undefined,
})

const problem = useProblem()
watch(error, (e) => {
  if (!e) return
  const missing = (e as { statusCode?: number }).statusCode === 404
  problem.show({
    title: missing ? 'Community not found' : 'We could not open this community',
    message: missing ? 'It may have been removed, or the address is wrong.' : 'Check your connection and try again.',
    backTo: '/explore',
  })
}, { immediate: true })
</script>

<template>
  <CommunityView v-if="community" :community="community" @refresh="refresh()" />
  <div v-else class="flex flex-col gap-5" aria-busy="true">
    <USkeleton class="-mx-4 -mt-4 aspect-16/10 lg:mx-0 lg:mt-0 lg:rounded-xl" />
    <USkeleton class="h-8 w-full" />
    <USkeleton class="h-28 w-full rounded-xl" />
    <p v-if="status === 'error'" class="text-sm text-muted">
      This community could not be loaded.
    </p>
  </div>
</template>
