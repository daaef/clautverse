<script setup lang="ts">
// Community home. Guests and non-members see the header and the top posts, then a join card;
// Originals and Missions are for accounts (gated for guests). The API decides what each viewer may read.
import type { CommunityDetail, DropItem, Page } from '~/types/explore'

definePageMeta({ layout: 'app', rail: false })

const route = useRoute()
const slug = String(route.params.slug)
const { data: community, error } = await useFetch<CommunityDetail>(`/api/communities/slug/${slug}`)
if (error.value || !community.value) {
  throw createError({ statusCode: 404, statusMessage: 'Community not found', fatal: true })
}
const c = community.value

useSeoMeta({
  title: `${c.name} · Clautverse`,
  description: c.description ?? `${c.name} on Clautverse`,
  ogImage: c.coverUrl ?? c.imageUrl ?? undefined,
})

const TOP_POSTS = 3
const { join, isMember } = useJoinCommunity()
const member = computed(() => isMember(c))
const { data: drops, refresh } = await useFetch<Page<DropItem>>(`/api/communities/${c.id}/drops`, { query: { limit: 20 } })
// The author's own posts that are waiting for review: not in the timeline yet, so they are shown here until approved.
const waiting = ref<DropItem[]>([])
async function onPosted(post: DropItem) {
  if (post.status === 'pending_review') waiting.value.unshift(post)
  else await refresh()
}
// Everyone sees the top posts; the rest is for members.
const posts = computed(() => (member.value ? drops.value?.items : drops.value?.items.slice(0, TOP_POSTS)) ?? [])

const gate = useAccountGate()
const notify = useNotify()
const tab = ref('community')
const tabs = [
  { label: 'Community', value: 'community' },
  { label: 'Originals', value: 'originals' },
  { label: 'Missions', value: 'missions' },
]
// Originals and Missions need an account: a guest stays on Community and is shown the gate.
watch(tab, (value) => {
  if (value === 'community') return
  const allowed = !!gate.run(() => true)
  if (!allowed) tab.value = 'community'
  else notify.info('Coming soon', `${value === 'originals' ? 'Originals' : 'Missions'} for this community are being built.`)
})

function back() {
  if (import.meta.client && window.history.length > 1) useRouter().back()
  else navigateTo('/explore')
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <header class="relative -mx-4 -mt-4 overflow-hidden lg:mx-0 lg:mt-0 lg:rounded-xl">
      <AppImage :src="c.coverUrl ?? c.imageUrl" :alt="c.name" class="aspect-16/10 w-full" />
      <div class="absolute inset-0 bg-linear-to-t from-default via-default/20 to-default/40" aria-hidden="true" />
      <UButton
          icon="i-lucide-chevron-left"
          color="neutral"
          variant="soft"
          class="absolute top-3 left-4 rounded-full"
          aria-label="Back"
          @click="back"
      />
      <div class="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
        <div class="min-w-0">
          <p class="text-xs text-muted">
            {{ formatCount(c.memberCount) }} Members
          </p>
          <h1 class="flex items-center gap-2 text-2xl font-bold text-highlighted">
            <span class="truncate">{{ c.name }}</span>
            <UIcon v-if="c.verified" name="i-lucide-badge-check" class="size-5 shrink-0 text-brand-purple" />
            <span v-if="c.verified" class="sr-only">Verified</span>
          </h1>
        </div>
        <UButton v-if="member" label="Joined" color="neutral" variant="soft" size="sm" disabled />
        <UButton v-else label="Join" color="neutral" variant="solid" size="sm" @click="join(c)" />
      </div>
    </header>

    <UTabs v-model="tab" :items="tabs" :content="false" variant="link" color="neutral" />

    <section aria-labelledby="top-posts" class="flex flex-col gap-3">
      <h2 id="top-posts" class="text-sm font-semibold text-highlighted">
        {{ member ? 'Posts' : 'Top Posts' }}
      </h2>
      <PostComposer v-if="member" :community-id="c.id" @posted="onPosted" />
      <PostCard v-for="d in waiting" :key="d.id" :drop="d" />
      <PostCard v-for="d in posts" :key="d.id" :drop="d" />
      <p v-if="!posts.length && !waiting.length" class="text-sm text-muted">
        No posts yet.
      </p>
      <CommunityJoinGate v-if="!member" :community="c" />
    </section>
  </div>
</template>
