<script setup lang="ts">
// Fan onboarding (plan decision 14): Interest, Country, Show, Season, Fave, then the Welcome Aboard modal.
// Only the interest is required. Every later step has Skip; Skip clears that step (and the ones that depend on it).
// Each step saves as you go (PUT /api/onboarding) so a reload resumes; the last step finishes it (POST .../complete).
import type {
  OnboardingCategory, OnboardingCountry, OnboardingSeason, OnboardingShow, OnboardingState, OnboardingStar,
} from '~/types/onboarding'

definePageMeta({ layout: 'focus' })
useSeoMeta({ title: 'Welcome · Clautverse' })

type Step = 'interest' | 'country' | 'show' | 'season' | 'fave'

const notify = useNotify()
// Nothing is awaited: the page opens at once, the interests show as placeholders, and the fan's saved progress is
// applied the moment it arrives (it is already there on a first load from the server).
const { data: categories } = useFetch<{ items: OnboardingCategory[] }>('/api/categories', { lazy: true })
const { data: saved } = useFetch<OnboardingState>('/api/onboarding', { lazy: true }) // resume where the fan stopped

// Interests: one or more. The first one picked (the primary) is what the country, show, season and Fave steps follow.
const categoryIds = ref<string[]>([])
const categoryId = computed(() => categoryIds.value[0] ?? null)
// Interests that are not open yet which the fan asked to hear about.
const notifyIds = ref<string[]>([])
const countryId = ref<string | null>(null)
const showId = ref<string | null>(null)
const seasonId = ref<string | null>(null)
const talentIds = ref<string[]>([])

const step = ref<Step>('interest')
const trail = ref<Step[]>([]) // where Back goes
const busy = ref(false)
const welcomeOpen = ref(false)

// ---- Data for each step. Fetched when the step opens, so each one always matches the choices made before it.
const { data: countries, status: countriesStatus, execute: loadCountries } = useFetch<{ items: OnboardingCountry[] }>('/api/countries', {
  key: 'ob-countries', query: computed(() => ({ categoryId: categoryId.value })), immediate: false, watch: false,
})
const { data: shows, status: showsStatus, execute: loadShows } = useFetch<{ items: OnboardingShow[] }>('/api/shows', {
  key: 'ob-shows', query: computed(() => ({ categoryId: categoryId.value, countryId: countryId.value ?? undefined })), immediate: false, watch: false,
})
const { data: seasons, status: seasonsStatus, execute: loadSeasons } = useFetch<{ items: OnboardingSeason[] }>('/api/seasons', {
  key: 'ob-seasons', query: computed(() => ({ showId: showId.value })), immediate: false, watch: false,
})
const { data: stars, status: starsStatus, execute: loadStars } = useFetch<{ items: OnboardingStar[] }>('/api/talents', {
  key: 'ob-stars',
  // The narrowest choice made so far decides who is listed: season, else show, else country, else the whole interest.
  query: computed(() => ({
    categoryId: categoryId.value,
    ...(seasonId.value ? { seasonId: seasonId.value } : showId.value ? { showId: showId.value } : countryId.value ? { countryId: countryId.value } : {}),
  })),
  immediate: false,
  watch: false,
})
const loaders: Record<Step, () => Promise<void> | void> = {
  interest: () => {},
  country: () => loadCountries(),
  show: () => loadShows(),
  season: () => loadSeasons(),
  fave: () => loadStars(),
}
// Pick up where the fan stopped, once, and only if they have not already started choosing on this visit.
let restored = false
watch(saved, (value) => {
  if (!value || restored) return
  restored = true
  if (categoryIds.value.length) return
  const s = value.selections
  categoryIds.value = s.categoryIds
  notifyIds.value = s.notifyCategoryIds
  countryId.value = s.countryId
  showId.value = s.showIds[0] ?? null
  seasonId.value = s.seasonIds[0] ?? null
  talentIds.value = s.talentIds
  if (s.categoryIds[0]) {
    step.value = 'country'
    void loaders.country()
  }
}, { immediate: true })

// What the picked Stars unlock (shown beside the Fave step): the communities they own, found by the API.
const { data: unlockData, execute: loadUnlocks } = useFetch<{ items: { id: string, name: string, imageUrl: string | null }[] }>('/api/communities', {
  key: 'ob-unlocks', query: computed(() => ({ talentIds: talentIds.value.join(','), limit: 10 })), immediate: false, watch: false,
})
let unlockTimer: ReturnType<typeof setTimeout> | undefined
watch(talentIds, (ids) => {
  clearTimeout(unlockTimer)
  if (!ids.length) { unlockData.value = undefined; return }
  unlockTimer = setTimeout(() => loadUnlocks(), 300)
})
onBeforeUnmount(() => clearTimeout(unlockTimer))

// ---- Labels
const category = computed(() => categories.value?.items.find(c => c.id === categoryId.value))
const extraInterests = computed(() => Math.max(categoryIds.value.length - 1, 0))
const interestLabel = computed(() => `${category.value?.name ?? 'Your interest'}${extraInterests.value ? ` +${extraInterests.value}` : ''}`)
const country = computed(() => countries.value?.items.find(c => c.id === countryId.value))

// ---- Countries: the most popular first; the rest behind a button.
const POPULAR = 9
const showAllCountries = ref(false)
const visibleCountries = computed(() => {
  const all = countries.value?.items ?? []
  return showAllCountries.value ? all : all.slice(0, POPULAR)
})

// ---- Search on the show and Fave steps (the lists are small, so this filters what is already loaded).
const showQuery = ref('')
const starQuery = ref('')
const matches = (text: string, q: string) => text.toLowerCase().includes(q.trim().toLowerCase())
const visibleShows = computed(() => (shows.value?.items ?? []).filter(s => matches(s.name, showQuery.value)))
const visibleStars = computed(() => (stars.value?.items ?? []).filter(s => matches(s.name, starQuery.value)))

// ---- The live preview beside the steps (desktop) and the little cheer after a pick.
const STEPS = 5
const pulse = ref(0)
const cheer = ref<string | null>(null)
let cheerTimer: ReturnType<typeof setTimeout> | undefined
const CHEERS = ['Nice pick!', 'Great taste!', 'Love that one', 'Good choice']
function cheerUp() {
  pulse.value++
  cheer.value = CHEERS[pulse.value % CHEERS.length]!
  clearTimeout(cheerTimer)
  cheerTimer = setTimeout(() => { cheer.value = null }, 1800)
}
onBeforeUnmount(() => clearTimeout(cheerTimer))
const preview = computed(() => ({
  interest: category.value ? { name: interestLabel.value, icon: CATEGORY_ICONS[category.value.slug] ?? 'i-lucide-star' } : null,
  country: country.value ? { code: country.value.code, name: country.value.name } : null,
  show: showId.value ? shows.value?.items.find(s => s.id === showId.value) ?? null : null,
  season: seasonId.value ? (() => { const s = seasons.value?.items.find(x => x.id === seasonId.value); return s ? `${s.name}${s.year ? ` (${s.year})` : ''}` : null })() : null,
  faves: (stars.value?.items ?? []).filter(s => talentIds.value.includes(s.id)),
  unlocks: talentIds.value.length ? unlockData.value?.items ?? [] : [],
}))

// ---- Choosing. A new choice clears the ones that depended on the old one.
function toggleNotify(id: string) {
  if (notifyIds.value.includes(id)) { notifyIds.value = notifyIds.value.filter(c => c !== id); return }
  notifyIds.value = [...notifyIds.value, id]
  const name = categories.value?.items.find(c => c.id === id)?.name
  notify.info(`We'll tell you when ${name ?? 'it'} opens`)
}

// Tap to pick, tap again to undo. If the first (primary) interest changes, what hung off it is cleared.
function toggleCategory(id: string) {
  const before = categoryId.value
  if (categoryIds.value.includes(id)) categoryIds.value = categoryIds.value.filter(c => c !== id)
  else { categoryIds.value = [...categoryIds.value, id]; cheerUp() }
  if (categoryId.value !== before) {
    countryId.value = showId.value = seasonId.value = null
    talentIds.value = []
  }
}
function pickCountry(id: string) {
  if (countryId.value === id) return
  cheerUp()
  countryId.value = id
  showId.value = seasonId.value = null
  talentIds.value = []
}
function pickShow(id: string) {
  if (showId.value === id) return
  cheerUp()
  showId.value = id
  seasonId.value = null
  talentIds.value = []
}
function pickSeason(id: string) {
  if (seasonId.value === id) return
  cheerUp()
  seasonId.value = id
  talentIds.value = []
}
function toggleStar(id: string) {
  if (!talentIds.value.includes(id)) cheerUp()
  talentIds.value = talentIds.value.includes(id) ? talentIds.value.filter(t => t !== id) : [...talentIds.value, id]
}

const body = () => ({
  categoryIds: categoryIds.value,
  notifyCategoryIds: notifyIds.value,
  countryId: countryId.value,
  showIds: showId.value ? [showId.value] : [],
  seasonIds: seasonId.value ? [seasonId.value] : [],
  talentIds: talentIds.value,
})

async function go(next: Step) {
  busy.value = true
  try {
    await $fetch('/api/onboarding', { method: 'PUT', body: body() })
    trail.value.push(step.value)
    step.value = next
    await loaders[next]()
  }
  catch (e) {
    notify.error('Could not save your choice', e)
  }
  finally {
    busy.value = false
  }
}
function back() {
  const previous = trail.value.pop()
  if (previous) step.value = previous
}

// Skip clears this step, then moves on. Skipping the show also skips the season (a season belongs to a show).
function skip() {
  if (step.value === 'country') { countryId.value = showId.value = seasonId.value = null; talentIds.value = []; return go('show') }
  if (step.value === 'show') { showId.value = seasonId.value = null; talentIds.value = []; return go('fave') }
  if (step.value === 'season') { seasonId.value = null; talentIds.value = []; return go('fave') }
  talentIds.value = []
  return finish()
}

async function finish() {
  busy.value = true
  try {
    await $fetch('/api/onboarding/complete', { method: 'POST', body: body() })
    welcomeOpen.value = true
  }
  catch (e) {
    notify.error('Could not finish setting up', e)
  }
  finally {
    busy.value = false
  }
}
// The guard re-checks the session on this navigation: onboarding is done, so "/" is now the home feed.
const goHome = () => navigateTo('/')
</script>

<template>
  <SplitShell>
    <Transition name="ob-step" mode="out-in">
      <!-- 1. Interest (required: no Skip) -->
      <OnboardingShell v-if="step === 'interest'" key="interest" :step="1" :steps="STEPS" title="What are you into?" subtitle="Pick your interests to discover people, communities, and experiences you'll love." hint="Sets what you see first. Tap again to undo.">
        <div v-if="!categories" class="flex flex-wrap gap-3" aria-busy="true">
          <USkeleton v-for="n in 8" :key="n" class="h-11 w-28 rounded-full" />
        </div>
        <InterestPicker
            v-else
            :categories="categories.items"
            :selected="categoryIds"
            :notify="notifyIds"
            notifiable
            @toggle="toggleCategory"
            @toggle-notify="toggleNotify"
        />
        <template #footer>
          <UButton label="Next" variant="brand" block class="disabled:opacity-40" :disabled="!categoryIds.length" :loading="busy" @click="go('country')" />
        </template>
      </OnboardingShell>

      <!-- 2. Country -->
      <OnboardingShell
          v-else-if="step === 'country'"
          key="country"
          :step="2"
          :steps="STEPS"
          title="Where's your show from?"
          :subtitle="`${interestLabel} is picked. Now choose the country whose shows you follow.`"
          hint="Narrows your shows. Skip to see them all."
          can-go-back
          can-skip
          @back="back"
          @skip="skip"
      >
        <p class="mb-3 text-sm text-muted">
          Popular
        </p>
        <div v-if="countriesStatus === 'pending'" class="flex flex-wrap gap-3" aria-busy="true">
          <USkeleton v-for="n in 9" :key="n" class="h-11 w-28 rounded-full" />
        </div>
        <div v-else class="flex flex-wrap gap-3">
          <ChoiceChip v-for="(c, i) in visibleCountries" :key="c.id" class="cv-rise" :style="{ '--i': Math.min(i, 12) }" :selected="countryId === c.id" @click="pickCountry(c.id)">
            <UIcon :name="`i-flag-${c.code.toLowerCase()}-4x3`" class="size-4 shrink-0" />
            {{ c.name }}
          </ChoiceChip>
        </div>
        <UButton
            v-if="!showAllCountries && (countries?.items.length ?? 0) > POPULAR"
            label="Show all countries"
            color="neutral"
            variant="link"
            class="mt-4 self-start"
            @click="showAllCountries = true"
        />
        <template #footer>
          <UButton label="Next" variant="brand" block class="disabled:opacity-40" :disabled="!countryId" :loading="busy" @click="go('show')" />
        </template>
      </OnboardingShell>

      <!-- 3. Show -->
      <OnboardingShell
          v-else-if="step === 'show'"
          key="show"
          :step="3"
          :steps="STEPS"
          title="Pick your show"
          :subtitle="country ? `${category?.name ?? ''} shows airing in ${country.name}.` : `${category?.name ?? ''} shows.`"
          hint="Finds the Stars from it. Skip to see everyone."
          can-go-back
          can-skip
          @back="back"
          @skip="skip"
      >
        <UInput v-model="showQuery" type="search" icon="i-cv-discover" placeholder="Search" aria-label="Search shows" autocomplete="off" class="mb-4" />
        <div v-if="showsStatus === 'pending'" class="flex flex-col gap-3" aria-busy="true">
          <USkeleton v-for="n in 5" :key="n" class="h-[76px] w-full rounded-xl" />
        </div>
        <p v-else-if="!visibleShows.length" class="text-sm text-muted">
          {{ showQuery.trim() ? `No shows match “${showQuery.trim()}”.` : 'No shows here yet. You can skip this step.' }}
        </p>
        <div v-else class="flex flex-col gap-3">
          <ChoiceRow v-for="(s, i) in visibleShows" :key="s.id" class="cv-rise" :style="{ '--i': Math.min(i, 10) }" name="show" :value="s.id" :selected="showId === s.id" @select="pickShow(s.id)">
            <AppImage :src="s.imageUrl" :alt="s.name" class="size-[52px] shrink-0 rounded-lg" />
            <span class="min-w-0">
              <span class="block truncate text-sm font-semibold text-highlighted">{{ s.name }}</span>
              <span v-if="s.network" class="block truncate text-xs text-muted">{{ s.network }}</span>
            </span>
          </ChoiceRow>
        </div>
        <template #footer>
          <UButton label="Next" variant="brand" block class="disabled:opacity-40" :disabled="!showId" :loading="busy" @click="go('season')" />
        </template>
      </OnboardingShell>

      <!-- 4. Season -->
      <OnboardingShell
          v-else-if="step === 'season'"
          key="season"
          :step="4"
          :steps="STEPS"
          title="Select Season"
          subtitle="Select the season your favorite appeared in."
          hint="Narrows the Stars to that season."
          can-go-back
          can-skip
          @back="back"
          @skip="skip"
      >
        <p class="mb-3 text-sm font-semibold text-highlighted">
          Most Recent
        </p>
        <div v-if="seasonsStatus === 'pending'" class="flex flex-col gap-3" aria-busy="true">
          <USkeleton v-for="n in 6" :key="n" class="h-14 w-full rounded-xl" />
        </div>
        <div v-else class="flex flex-col gap-2">
          <ChoiceRow v-for="(s, i) in seasons?.items ?? []" :key="s.id" class="cv-rise" :style="{ '--i': Math.min(i, 10) }" name="season" :value="s.id" :selected="seasonId === s.id" @select="pickSeason(s.id)">
            <UIcon name="i-lucide-star" class="size-5 shrink-0 text-brand-purple" />
            <span class="text-sm font-medium text-highlighted">{{ s.name }}<template v-if="s.year"> ({{ s.year }})</template></span>
          </ChoiceRow>
        </div>
        <template #footer>
          <UButton label="Next" variant="brand" block class="disabled:opacity-40" :disabled="!seasonId" :loading="busy" @click="go('fave')" />
        </template>
      </OnboardingShell>

      <!-- 5. Fave -->
      <OnboardingShell
          v-else
          key="fave"
          :step="5"
          :steps="STEPS"
          title="Pick your Fave"
          subtitle="Pick the talents you love and connect with fans who can't get enough of them either."
          hint="Their communities show up first."
          can-go-back
          can-skip
          @back="back"
          @skip="skip"
      >
        <UInput v-model="starQuery" type="search" icon="i-cv-discover" placeholder="Search" aria-label="Search Stars" autocomplete="off" class="mb-4" />
        <div v-if="starsStatus === 'pending'" class="grid grid-cols-3 gap-3" aria-busy="true">
          <USkeleton v-for="n in 9" :key="n" class="aspect-3/4 rounded-full" />
        </div>
        <p v-else-if="!visibleStars.length" class="text-sm text-muted">
          {{ starQuery.trim() ? `No one matches “${starQuery.trim()}”.` : 'No Stars here yet. You can skip this step.' }}
        </p>
        <div v-else class="grid grid-cols-3 gap-3 pb-2">
          <FaveTile
              v-for="(s, i) in visibleStars"
              :key="s.id"
              class="cv-rise"
              :style="{ '--i': Math.min(i, 12) }"
              :name="s.name"
              :image-url="s.imageUrl"
              :selected="talentIds.includes(s.id)"
              :dim="talentIds.length > 0"
              @toggle="toggleStar(s.id)"
          />
        </div>
        <template #footer>
          <UButton label="Complete" variant="brand" block class="disabled:opacity-40" :disabled="!talentIds.length" :loading="busy" @click="finish" />
        </template>
      </OnboardingShell>
    </Transition>

    <WelcomeAboardModal v-model:open="welcomeOpen" @done="goHome" />

    <template #aside>
      <OnboardingPreview v-bind="preview" :cheer="cheer" :pulse="pulse" />
    </template>
  </SplitShell>
</template>

<style scoped>
/* A short fade and slide between steps; skipped for people who ask for less motion. */
.ob-step-enter-active,
.ob-step-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}
.ob-step-enter-from {
  opacity: 0;
  transform: translateX(12px);
}
.ob-step-leave-to {
  opacity: 0;
  transform: translateX(-12px);
}
@media (prefers-reduced-motion: reduce) {
  .ob-step-enter-active,
  .ob-step-leave-active {
    transition: none;
  }
}
</style>
