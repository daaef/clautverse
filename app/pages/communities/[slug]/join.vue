<script setup lang="ts">
// Joining a community: "What kind of fan?". The fan picks one lane, then POST /api/communities/:id/join.
// Guests never get here (the route guard sends them to sign in); the API checks everything again.
import type { CommunityDetail } from '~/types/explore'

definePageMeta({ layout: 'focus' })

const slug = String(useRoute().params.slug)
const notify = useNotify()
// Lazy: the lane screen opens at once; the community row fills in (and Join waits for it) when it arrives.
const { data: community, error } = useSwrFetch<CommunityDetail>(`/api/communities/slug/${slug}`)
const c = computed(() => community.value)
useSeoMeta({ title: () => c.value ? `Join ${c.value.name} · Clautverse` : 'Join · Clautverse', robots: 'noindex' })

const problem = useProblem()
watch(error, (e) => {
  if (e) problem.show({ title: 'We could not open this community', message: 'It may have been removed, or the connection dropped.', backTo: '/explore' })
}, { immediate: true })
// Already a member: nothing to pick, go to the community.
watch(c, (value) => { if (value?.viewerMembership?.status === 'active') void navigateTo(`/communities/${slug}`, { replace: true }) }, { immediate: true })

const lane = ref<LaneCode | null>(null)
const infoOpen = ref(false)
const pulse = ref(0)
const picked = computed(() => LANES.find(l => l.code === lane.value) ?? null)
function pick(code: LaneCode) {
  lane.value = code
  pulse.value++
}

// Join goes first: the community page opens at once ("Joining…") while the join is saved. If the join fails, the shared
// pop-up says why and brings the fan back to this screen with their lane still picked.
const joiningId = useState<string | null>('joining-community', () => null)
const justJoined = useState<string | null>('just-joined', () => null)
const { run } = useNavigateFirst()
const joining = computed(() => !!c.value && joiningId.value === c.value.id)
async function join() {
  const target = c.value
  if (!target || !lane.value || joiningId.value) return
  const chosen = lane.value
  joiningId.value = target.id
  await run({
    to: `/communities/${slug}`,
    backTo: `/communities/${slug}/join`,
    task: async () => { await $fetch<unknown>(`/api/communities/${target.id}/join`, { method: 'POST', body: { lane: chosen } }) },
    onDone: async () => {
      // The community page and the cards read the membership from the API: drop what was cached, refresh what is open.
      clearNuxtData(key => key.includes('/api/communities') || key.includes('/api/discover'))
      await refreshNuxtData(swrKey(`/api/communities/slug/${slug}`))
      justJoined.value = slug
      notify.success(`You joined ${target.name}`)
    },
    // A fan who was removed (and is still blocked) gets the plain "access denied" of the design, never the reason.
    describe: (e) => {
      const err = parseApiError(e)
      return err.code === 'FORBIDDEN'
        ? { title: 'Access Denied', message: 'You can\'t join this community at the moment.' }
        : { title: `Could not join ${target.name}`, message: err.message }
    },
  })
  joiningId.value = null
}

function back() {
  if (import.meta.client && window.history.length > 1) useRouter().back()
  else navigateTo(`/communities/${slug}`)
}
</script>

<template>
  <SplitShell>
  <section class="flex flex-1 flex-col lg:flex-none" aria-labelledby="join-title">
    <div class="flex h-10 items-center justify-between">
      <UButton icon="i-cv-back" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="Back" @click="back" />
      <span class="text-base font-semibold text-highlighted">Join Community</span>
      <UButton icon="i-lucide-info" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="How lanes work" @click="infoOpen = true" />
    </div>

    <NuxtLink v-if="c" :to="`/communities/${slug}`" class="mt-6 flex items-center gap-3">
      <UAvatar :src="c.imageUrl ?? undefined" :alt="c.name" size="lg" />
      <span class="flex min-w-0 items-center gap-1.5 font-semibold text-highlighted">
        <span class="truncate">{{ c.name }}</span>
        <UIcon v-if="c.verified" name="i-lucide-badge-check" class="size-4 shrink-0 text-brand-purple" />
        <span v-if="c.verified" class="sr-only">Verified</span>
      </span>
      <UIcon name="i-lucide-chevron-right" class="ml-auto size-5 shrink-0 text-muted" aria-hidden="true" />
    </NuxtLink>
    <div v-else class="mt-6 flex items-center gap-3" aria-busy="true">
      <USkeleton class="size-10 rounded-full" />
      <USkeleton class="h-4 w-40" />
    </div>

    <h1 id="join-title" class="mt-6 text-3xl leading-tight font-semibold text-highlighted">
      What kind of fan?
    </h1>
    <p class="mt-3 text-sm text-muted">
      Pick your lane. You can always change it later in settings.
    </p>

    <div class="mt-6 flex flex-1 flex-col gap-3 pb-2" role="radiogroup" aria-labelledby="join-title">
      <ChoiceRow v-for="(l, i) in LANES" :key="l.code" class="cv-rise" :style="{ '--i': i }" name="lane" :value="l.code" :selected="lane === l.code" @select="pick(l.code)">
        <img :src="l.art" alt="" width="64" height="64" class="size-16 shrink-0" loading="lazy">
        <span class="min-w-0">
          <span class="block text-sm font-semibold text-highlighted">{{ l.name }}</span>
          <span class="block text-xs text-muted">{{ l.blurb }}</span>
        </span>
      </ChoiceRow>
    </div>

    <div class="sticky bottom-0 -mx-6 mt-4 bg-linear-to-t from-default via-default to-transparent px-6 pt-6">
      <UButton label="Join Community" variant="brand" block class="disabled:opacity-40" :disabled="!lane || !c" :loading="joining" @click="join" />
    </div>

    <HowLanesModal v-model:open="infoOpen" />
  </section>

    <template #aside>
      <GhostPanel :pulse="pulse">
        <Transition name="cv-bloom" mode="out-in">
          <div v-if="picked" :key="picked.code" class="absolute inset-x-0 bottom-[8%] flex flex-col items-center gap-2">
            <img :src="picked.art" alt="" width="160" height="160" class="cv-float size-40">
            <span class="rounded-full bg-elevated px-4 py-2 text-sm font-semibold text-highlighted ring ring-default">{{ picked.name }}</span>
          </div>
        </Transition>
      </GhostPanel>
    </template>
  </SplitShell>
</template>
