<script setup lang="ts">
// My community profile: lane, XP earned here, my tier, what I did here, and the badges (earned ones in colour).
import { TIERS } from '~~/shared/utils/tiers'

definePageMeta({ layout: 'app', rail: false })
const slug = String(useRoute().params.slug)
// Nothing is awaited: the page opens with a skeleton, finds the community (from the cache when we have it), then loads my profile.
const { data: community } = useSwrFetch<{ id: string, name: string }>(`/api/communities/slug/${slug}`)
const { data: me, status, error, execute } = useFetch<{
  lane: { code: string, name: string } | null
  xp: number
  tier: { key: string, name: string, blurb: string, next: { name: string, minXp: number } | null, progress: number }
  badges: { key: string, name: string, earned: boolean }[]
  activity: { posts: number, missions: number, xp: number }
}>(() => `/api/communities/${community.value?.id}/me`, { immediate: false, watch: false, key: `cprofile-${slug}` })
watch(community, (c) => { if (c) void execute() }, { immediate: true })
useSeoMeta({ title: () => `My profile${community.value ? ` in ${community.value.name}` : ''} · Clautverse` })

const session = useSession()
const name = computed(() => session.value?.displayName ?? (session.value?.username ? `@${session.value.username}` : 'You'))
const tierArt = computed(() => TIERS.find(t => t.key === me.value?.tier.key)?.art)
const artFor = (key: string) => TIERS.find(t => t.key === key)?.art
</script>

<template>
  <div>
    <PageHeader title="Community Profile" :back-to="`/communities/${slug}`" />
    <div v-if="!me && status !== 'error'" class="flex flex-col gap-3" aria-busy="true">
      <USkeleton class="h-20 w-full rounded-xl" />
      <USkeleton class="h-28 w-full rounded-xl" />
    </div>
    <UAlert v-else-if="error || !me" color="error" variant="subtle" title="We could not load your profile here" description="You need to be a member of this community." />
    <div v-else class="flex flex-col gap-5">
      <div class="flex items-center gap-3">
        <UAvatar :src="session?.avatarUrl ?? undefined" icon="i-cv-profile" size="3xl" />
        <div class="min-w-0 flex-1">
          <p class="truncate text-xl font-semibold text-highlighted">
            {{ name }}
          </p>
          <UBadge v-if="me.lane" :label="me.lane.name" color="primary" variant="subtle" />
        </div>
        <NuxtLink :to="`/communities/${slug}/xp`" class="rounded-full bg-elevated px-3 py-1.5 text-sm font-semibold text-highlighted ring ring-default">
          {{ formatCount(me.xp) }}XP
        </NuxtLink>
      </div>

      <section class="flex items-center gap-3 rounded-xl bg-elevated p-4 ring ring-default" aria-labelledby="tier-title">
        <div class="min-w-0 flex-1">
          <h2 id="tier-title" class="font-semibold text-highlighted">
            {{ me.tier.name }}
          </h2>
          <p class="mt-1 text-sm text-muted">
            {{ me.tier.blurb }}
          </p>
          <div v-if="me.tier.next" class="mt-3">
            <div class="h-1.5 overflow-hidden rounded-full bg-default" role="progressbar" :aria-valuenow="Math.round(me.tier.progress * 100)" aria-valuemin="0" aria-valuemax="100" aria-label="Progress to the next tier">
              <div class="h-full rounded-full bg-linear-to-r from-brand-purple to-brand-gold" :style="{ width: `${Math.round(me.tier.progress * 100)}%` }" />
            </div>
            <p class="mt-1 text-xs text-muted">
              {{ formatCount(me.tier.next.minXp - me.xp) }}XP to {{ me.tier.next.name }}
            </p>
          </div>
        </div>
        <img v-if="tierArt" :src="tierArt" :alt="`${me.tier.name} badge`" width="80" height="80" class="size-20 shrink-0 object-contain">
      </section>

      <section aria-labelledby="activity-title">
        <h2 id="activity-title" class="mb-3 text-sm font-semibold text-highlighted">
          My Activities
        </h2>
        <div class="grid grid-cols-3 gap-3">
          <div class="rounded-xl bg-elevated p-4 text-center ring ring-default">
            <p class="text-2xl font-semibold text-highlighted">
              {{ me.activity.posts }}
            </p>
            <p class="text-xs text-muted">
              Posts
            </p>
          </div>
          <div class="rounded-xl bg-elevated p-4 text-center ring ring-default">
            <p class="text-2xl font-semibold text-highlighted">
              {{ me.activity.missions }}
            </p>
            <p class="text-xs text-muted">
              Missions
            </p>
          </div>
          <NuxtLink :to="`/communities/${slug}/xp`" class="rounded-xl bg-elevated p-4 text-center ring ring-default">
            <p class="text-2xl font-semibold text-highlighted">
              {{ formatCount(me.activity.xp) }}
            </p>
            <p class="text-xs text-muted">
              XP Earned
            </p>
          </NuxtLink>
        </div>
      </section>

      <section aria-labelledby="badges-title">
        <h2 id="badges-title" class="mb-3 text-sm font-semibold text-highlighted">
          Badges & Achievements
        </h2>
        <ul class="grid grid-cols-3 gap-4 rounded-xl bg-elevated p-4 ring ring-default">
          <li v-for="b in me.badges" :key="b.key" class="flex flex-col items-center gap-1 text-center">
            <img :src="artFor(b.key)" :alt="b.name" width="72" height="72" class="size-[72px] object-contain" :class="b.earned ? '' : 'opacity-30 grayscale'" loading="lazy">
            <span class="text-xs" :class="b.earned ? 'text-highlighted' : 'text-muted'">{{ b.name }}<span v-if="!b.earned" class="sr-only"> (locked)</span></span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
