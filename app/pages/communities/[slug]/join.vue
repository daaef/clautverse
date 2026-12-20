<script setup lang="ts">
// Joining a community: "What kind of fan?". The fan picks one lane, then POST /api/communities/:id/join.
// Guests never get here (the route guard sends them to sign in); the API checks everything again.
import type { CommunityDetail } from '~/types/explore'

definePageMeta({ layout: 'focus' })

const route = useRoute()
const slug = String(route.params.slug)
const notify = useNotify()
const { data: community, error } = await useSwrFetch<CommunityDetail>(`/api/communities/slug/${slug}`, {}, { blocking: true })
if (error.value || !community.value) {
  throw createError({ statusCode: 404, statusMessage: 'Community not found', fatal: true })
}
const c = community.value
useSeoMeta({ title: `Join ${c.name} · Clautverse`, robots: 'noindex' })

// Already a member: nothing to pick, go to the community.
if (c.viewerMembership?.status === 'active') await navigateTo(`/communities/${slug}`, { replace: true })

const lane = ref<LaneCode | null>(null)
const joining = ref(false)
const infoOpen = ref(false)
const pulse = ref(0)
const picked = computed(() => LANES.find(l => l.code === lane.value) ?? null)
function pick(code: LaneCode) {
  lane.value = code
  pulse.value++
}

async function join() {
  if (!lane.value) return
  joining.value = true
  try {
    await $fetch(`/api/communities/${c.id}/join`, { method: 'POST', body: { lane: lane.value } })
    // The community page and the cards read the membership from the API: drop what was cached before joining.
    clearNuxtData(key => key.includes('/api/communities') || key.includes('/api/discover'))
    notify.success(`You joined ${c.name}`)
    await navigateTo(`/communities/${slug}?joined=1`)
  }
  catch (e) {
    const err = parseApiError(e)
    // A fan who was removed (and is still blocked) gets the plain "access denied" of the design, never the reason.
    if (err.code === 'FORBIDDEN') {
      useToast().add({ title: 'Access Denied', description: 'You can\'t join this community at the moment.', color: 'error', icon: 'i-lucide-circle-alert' })
    }
    else {
      notify.error('Could not join', e)
    }
  }
  finally {
    joining.value = false
  }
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

    <NuxtLink :to="`/communities/${slug}`" class="mt-6 flex items-center gap-3">
      <UAvatar :src="c.imageUrl ?? undefined" :alt="c.name" size="lg" />
      <span class="flex min-w-0 items-center gap-1.5 font-semibold text-highlighted">
        <span class="truncate">{{ c.name }}</span>
        <UIcon v-if="c.verified" name="i-lucide-badge-check" class="size-4 shrink-0 text-brand-purple" />
        <span v-if="c.verified" class="sr-only">Verified</span>
      </span>
      <UIcon name="i-lucide-chevron-right" class="ml-auto size-5 shrink-0 text-muted" aria-hidden="true" />
    </NuxtLink>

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
      <UButton label="Join Community" variant="brand" block class="disabled:opacity-40" :disabled="!lane" :loading="joining" @click="join" />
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
