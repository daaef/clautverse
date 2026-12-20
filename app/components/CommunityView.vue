<script setup lang="ts">
// Community home. Guests and non-members see the header and the top fan posts, then a join card. Members get the full
// Community tab (live watch, fan posts and the composer), the Originals tab (a locked screen unless they hold an
// Original number) and Missions. The API decides what each viewer may read; this page only lays it out.
import type { CommunityDetail, DropItem, MissionItem, Page, WatchPartyItem } from '~/types/explore'

const props = defineProps<{ community: CommunityDetail }>()
const emit = defineEmits<{ refresh: [] }>()

const route = useRoute()
const router = useRouter()
const c = computed(() => props.community)

const TOP_POSTS = 3
const { join, isMember } = useJoinCommunity()
const member = computed(() => isMember(c.value))
const hasOriginal = computed(() => c.value.viewerMembership?.originalPosition != null)
const gate = useAccountGate()

// ---- Community tab: fan posts and a live watch, if one is on.
// The posts and the live watch fill in after the page opens (skeleton, or the cached copy straight away).
const { data: drops, status: dropsStatus, refresh } = useSwrFetch<Page<DropItem>>(`/api/communities/${props.community.id}/drops`, { by: 'fan', limit: 20 })
const { data: parties } = useSwrFetch<Page<WatchPartyItem & { link: string | null, rsvpCount: number }>>('/api/watch-parties', { communityId: props.community.id, status: 'upcoming', limit: 10 })
const liveParty = computed(() => parties.value?.items.find(p => p.status === 'live') ?? null)
// The author's own posts that are waiting for review: not in the timeline yet, so they are shown here until approved.
const waiting = ref<DropItem[]>([])
const composeOpen = ref(false)
async function onPosted(post: DropItem) {
  composeOpen.value = false
  if (post.status === 'pending_review') waiting.value.unshift(post)
  else await refresh()
}
// Everyone sees the top posts; the rest is for members.
const posts = computed(() => (member.value ? drops.value?.items : drops.value?.items.slice(0, TOP_POSTS)) ?? [])

// ---- Originals and Missions load when their tab is first opened.
const { data: originals, status: originalsStatus, execute: loadOriginals } = useFetch<Page<DropItem>>(`/api/communities/${props.community.id}/drops`, {
  query: { by: 'star', audience: 'originals_only', limit: 20 }, immediate: false, watch: false, key: `originals-${props.community.id}`,
})
const { data: missions, status: missionsStatus, execute: loadMissions, refresh: reloadMissions } = useFetch<Page<MissionItem>>('/api/missions', {
  query: { communityId: props.community.id, limit: 20 }, immediate: false, watch: false, key: `missions-${props.community.id}`,
})

const tab = ref('community')
const tabs = computed(() => [
  { label: 'Community', value: 'community' },
  { label: 'Originals', value: 'originals', badge: c.value.originalsPosts || undefined },
  { label: 'Missions', value: 'missions' },
])
// Originals and Missions need an account: a guest stays on Community and is shown the gate.
watch(tab, (value) => {
  if (value === 'community') return
  const allowed = !!gate.run(() => true)
  if (!allowed) { tab.value = 'community'; return }
  if (value === 'originals' && hasOriginal.value && !originals.value) void loadOriginals()
  if (value === 'missions' && !missions.value) void loadMissions()
})

// "Joining…" while a join that started on the lane screen is still being saved, and the Lurker pop-up once it succeeds.
const joiningId = useState<string | null>('joining-community', () => null)
const justJoined = useState<string | null>('just-joined', () => null)
const joining = computed(() => joiningId.value === props.community.id)
const menuOpen = ref(false)

// Where a mission's Go sends the fan: the post box open (?compose=1), or the conversation under a post (?reply=<post id>).
const replyOpen = ref(false)
const replyDropId = ref<string | null>(null)
function followMissionLink() {
  const { compose, reply } = route.query
  if (!compose && !reply) return
  void router.replace({ query: {} })
  gate.run(() => {
    if (compose && member.value) { tab.value = 'community'; composeOpen.value = true }
    if (typeof reply === 'string' && member.value) { replyDropId.value = reply; replyOpen.value = true }
  })
}
onMounted(followMissionLink)
// Go on a mission card changes the address while this page is already open, so follow it then too.
watch(() => route.query, followMissionLink)
const searchOpen = ref(false)

// Badges: joining earns Lurker; reaching a new tier after a mission earns the next one. Both show the pop-up.
const badge = reactive({ open: false, key: 'lurker', joined: false, at: null as string | null })
interface MeSummary { tier: { index: number, key: string }, badges: { key: string, earnedAt: string | null }[] }
let tierIndex = -1
async function loadTier(): Promise<MeSummary | null> {
  if (!member.value) return null
  try {
    return await $fetch<MeSummary>(`/api/communities/${props.community.id}/me`)
  }
  catch {
    return null
  }
}
async function onMissionDone() {
  await reloadMissions()
  const me = await loadTier()
  if (me && tierIndex >= 0 && me.tier.index > tierIndex) Object.assign(badge, { open: true, key: me.tier.key, joined: false, at: null })
  if (me) tierIndex = me.tier.index
}
async function showJoinedBadge() {
  if (justJoined.value !== props.community.slug || !member.value) return
  justJoined.value = null // the pop-up shows once, not on every visit
  const me = await loadTier()
  if (me) tierIndex = me.tier.index
  Object.assign(badge, { open: true, key: 'lurker', joined: true, at: me?.badges[0]?.earnedAt ?? null })
}
onMounted(async () => {
  if (justJoined.value === props.community.slug && member.value) return showJoinedBadge()
  const me = await loadTier()
  if (me) tierIndex = me.tier.index
})
// A join that finishes while this page is already open (it was started on the lane screen).
watch([justJoined, member], () => { void showJoinedBadge() })
async function onChanged() {
  clearNuxtData(key => key.includes('/api/communities') || key.includes('/api/discover'))
  emit('refresh')
}
async function onLeft() {
  await onChanged()
  tab.value = 'community'
  originals.value = undefined
  missions.value = undefined
  await refresh()
}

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
          icon="i-cv-back"
          color="neutral"
          variant="soft"
          class="absolute top-3 left-4 rounded-full"
          aria-label="Back"
          @click="back"
      />
      <UButton
          v-if="member"
          icon="i-lucide-ellipsis-vertical"
          color="neutral"
          variant="soft"
          class="absolute top-3 right-4 rounded-full"
          aria-label="More"
          @click="menuOpen = true"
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
        <UButton v-else-if="joining" label="Joining…" color="neutral" variant="soft" size="sm" loading disabled />
        <UButton v-else label="Join" color="neutral" variant="solid" size="sm" @click="join(c)" />
      </div>
    </header>

    <UTabs v-model="tab" :items="tabs" :content="false" variant="link" color="neutral" />

    <!-- Community -->
    <template v-if="tab === 'community'">
      <LiveWatchCard v-if="liveParty" :party="liveParty" :image="c.coverUrl ?? c.imageUrl" />

      <section aria-labelledby="top-posts" class="flex flex-col gap-3">
        <div class="flex items-center justify-between">
          <h2 id="top-posts" class="text-sm font-semibold text-highlighted">
            {{ member ? 'Fan Posts' : 'Top Posts' }}
          </h2>
          <UButton
              v-if="member"
              :icon="composeOpen ? 'i-lucide-x' : 'i-lucide-plus'"
              color="neutral"
              variant="soft"
              size="sm"
              class="size-8 justify-center rounded-full p-0"
              :aria-label="composeOpen ? 'Close the post box' : 'Write a post'"
              :aria-expanded="composeOpen"
              @click="composeOpen = !composeOpen"
          />
        </div>
        <PostComposer v-if="member && composeOpen" :community-id="c.id" @posted="onPosted" />
        <PostCard v-for="d in waiting" :key="d.id" :drop="d" />
        <PostCard v-for="d in posts" :key="d.id" :drop="d" />
        <div v-if="dropsStatus === 'pending' && !drops" class="flex flex-col gap-3" aria-busy="true">
          <USkeleton v-for="n in 2" :key="n" class="h-28 w-full rounded-xl" />
        </div>
        <p v-else-if="!posts.length && !waiting.length" class="text-sm text-muted">
          No posts yet.
        </p>
        <CommunityJoinGate v-if="!member" :community="c" />
      </section>
    </template>

    <!-- Originals -->
    <section v-else-if="tab === 'originals'" aria-labelledby="originals-title" class="flex flex-col gap-3">
      <h2 id="originals-title" class="text-sm font-semibold text-highlighted">
        Original Posts
      </h2>
      <div v-if="!hasOriginal" class="relative overflow-hidden rounded-xl bg-elevated ring ring-default">
        <div class="space-y-3 p-4 opacity-30 blur-xs" aria-hidden="true">
          <USkeleton v-for="n in 3" :key="n" class="h-20 w-full" />
        </div>
        <div class="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center">
          <UIcon name="i-lucide-lock" class="size-6 text-highlighted" />
          <p class="font-semibold text-highlighted">
            You Don't Have Access to This Post
          </p>
          <p class="text-sm text-muted">
            Originals are for the first 100 fans and community members. {{ member ? 'Your place was not one of the first 100.' : 'Join the community to unlock future Originals.' }}
          </p>
          <UButton v-if="!member" label="Join the community" variant="brand" size="sm" class="mt-1 h-9 px-6 text-sm lg:h-9" @click="join(c)" />
        </div>
      </div>
      <template v-else>
        <div v-if="originalsStatus === 'pending' && !originals" class="flex flex-col gap-3" aria-busy="true">
          <USkeleton v-for="n in 3" :key="n" class="h-28 w-full rounded-xl" />
        </div>
        <PostCard v-for="d in originals?.items ?? []" :key="d.id" :drop="d" extras :share-url="`/communities/${c.slug}`" />
        <p v-if="originals && !originals.items.length" class="text-sm text-muted">
          No Originals yet.
        </p>
      </template>
    </section>

    <!-- Missions -->
    <section v-else aria-labelledby="missions-title" class="flex flex-col gap-3">
      <h2 id="missions-title" class="text-sm font-semibold text-highlighted">
        Missions
      </h2>
      <div v-if="missionsStatus === 'pending' && !missions" class="flex flex-col gap-3" aria-busy="true">
        <USkeleton v-for="n in 2" :key="n" class="h-44 w-full rounded-xl" />
      </div>
      <MissionCard v-for="m in missions?.items ?? []" :key="m.id" :mission="m" :community-slug="c.slug" @done="onMissionDone" />
      <p v-if="missions && !missions.items.length" class="text-sm text-muted">
        No missions right now.
      </p>
      <p v-if="!member" class="text-sm text-muted">
        Join the community to complete missions.
      </p>
    </section>

    <CommunityMenu v-if="member" v-model:open="menuOpen" :community="c" @changed="onChanged" @left="onLeft" @search="searchOpen = true" />
    <CommunitySearchModal v-if="member" v-model:open="searchOpen" :community-id="c.id" />
    <RepliesModal v-if="replyDropId" v-model:open="replyOpen" :drop-id="replyDropId" @posted="onMissionDone" />
    <BadgeUnlockedModal v-model:open="badge.open" :tier-key="badge.key" :community-slug="c.slug" :joined="badge.joined" :earned-at="badge.at" />
  </div>
</template>
