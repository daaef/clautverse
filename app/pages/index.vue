<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'

definePageMeta({ layout: 'landing' })
useSeoMeta({
  title: 'Clautverse',
  description: 'Find your people, unlock exclusive access, and level up your fandom.',
})

// CTAs: stacked full-width on mobile, side by side on desktop.
// "Explore" lives in the layout header on desktop, so it only shows here on mobile.
const links = [
  { label: 'Get Started', to: '/auth', variant: 'brand', class: 'w-full lg:w-auto lg:min-w-60' },
  { label: 'Explore Clautverse', to: '/explore', variant: 'brand-outline', class: 'w-full lg:hidden' },
] satisfies ButtonProps[]

const features = [
  {
    icon: 'users',
    title: 'Find Your People',
    description: 'Join communities built around artists, creators, and icons you can\'t stop talking about.',
  },
  {
    icon: 'smartlock',
    title: 'Unlock Exclusive Access',
    description: 'Get content, updates, experiences, and perks reserved for true fans.',
  },
  {
    icon: 'magic-star',
    title: 'Level up your Fandom',
    description: 'Earn badges, complete challenges, and show the world how dedicated you are.',
  },
] as const

const ROTATE_MS = 3000
const active = ref(0)
const paused = ref(false)
const pageHidden = ref(false)
let timer: ReturnType<typeof setTimeout> | undefined

function select(i: number) {
  active.value = i
}

function schedule() {
  clearTimeout(timer)
  if (!import.meta.client || paused.value || pageHidden.value) return
  // Restarts whenever the active item changes (auto or manual) or pause ends,
  // so every item gets a full interval on screen.
  timer = setTimeout(() => {
    active.value = (active.value + 1) % features.length
  }, ROTATE_MS)
}

// Pause for mouse hover only (touch taps would otherwise leave it stuck paused)
const onPointerEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') paused.value = true }
const onPointerLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') paused.value = false }
// Pause for keyboard focus
const onFocusIn = (e: FocusEvent) => { if ((e.target as HTMLElement).matches(':focus-visible')) paused.value = true }
const onFocusOut = () => { paused.value = false }

function onVisibility() {
  pageHidden.value = document.hidden
}

watch([active, paused, pageHidden], schedule)
onMounted(() => {
  document.addEventListener('visibilitychange', onVisibility)
  schedule()
})
onBeforeUnmount(() => {
  clearTimeout(timer)
  document.removeEventListener('visibilitychange', onVisibility)
})
</script>

<template>
  <UPageHero
      title="Clautverse"
      orientation="horizontal"
      :links="links"
      :ui="{
        container: 'py-0 sm:py-0 lg:py-0 pb-10 lg:pb-0 lg:grid-cols-1',
        wrapper: 'max-w-xl lg:max-w-2xl',
        title: 'sr-only',
        body: 'mt-0',
        footer: 'mt-10 lg:mt-12',
        links: 'flex-col gap-4 lg:flex-row',
      }"
  >
    <!-- Rotating features: always 1, 2, 3 in this order at every screen size.
         The active item expands in place; items never change position. -->
    <template #body>
      <ul
          class="cv-features flex flex-col gap-6 lg:gap-8"
          @pointerenter="onPointerEnter"
          @pointerleave="onPointerLeave"
          @focusin="onFocusIn"
          @focusout="onFocusOut"
      >
        <li
            v-for="(f, i) in features"
            :key="f.title"
            class="cv-item"
            :class="{ 'is-active': i === active }"
        >
          <button
              type="button"
              class="cv-trigger"
              :aria-current="i === active ? 'true' : undefined"
              @click="select(i)"
          >
            <UIcon :name="`i-cv-${f.icon}${i === active ? '' : '-outline'}`" class="cv-icon" />
            <component :is="i === active ? 'h3' : 'span'" class="cv-title">{{ f.title }}</component>
          </button>
          <div class="cv-desc-wrap" :aria-hidden="i !== active">
            <div class="cv-desc-clip">
              <p class="cv-desc">{{ f.description }}</p>
            </div>
          </div>
        </li>
      </ul>
    </template>
  </UPageHero>
</template>

<style scoped>
/* ---- Rotating features ---- */
.cv-item { transition: none; }
.cv-trigger {
  display: flex;
  align-items: center;
  gap: 1rem;
  text-align: left;
  color: #b3b3b3;
  cursor: pointer;
}
.cv-trigger :deep(.cv-icon) { width: 1.5rem; height: 1.5rem; flex-shrink: 0; }
.cv-item:not(.is-active) .cv-title { white-space: nowrap; }
.cv-title { font-size: 1rem; font-weight: 500; line-height: 1.5; transition: color 0.4s ease; }

.cv-desc-wrap {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  visibility: hidden;
  transition: grid-template-rows 0.5s ease, opacity 0.35s ease, visibility 0s linear 0.5s;
}
.cv-desc-clip { min-height: 0; overflow: hidden; }
.cv-desc { padding-top: 0.75rem; font-size: 1rem; line-height: 1.625; color: #b3b3b3; }

/* Active state */
.is-active .cv-trigger { flex-direction: column; align-items: flex-start; gap: 1.25rem; color: #fff; cursor: default; }
.is-active .cv-title { font-size: 1.75rem; font-weight: 600; line-height: 1.2; letter-spacing: -0.025em; }
.is-active .cv-desc-wrap {
  grid-template-rows: 1fr;
  opacity: 1;
  visibility: visible;
  transition-delay: 0s;
}
/* Slide up + fade in whenever an item becomes active */
.is-active .cv-trigger,
.is-active .cv-desc { animation: cv-slide-in 0.55s cubic-bezier(0.22, 1, 0.36, 1) both; }
.is-active .cv-desc { animation-delay: 0.08s; }

@keyframes cv-slide-in {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}

@media (min-width: 1024px) {
  .cv-title { font-size: 1.125rem; }
  .cv-desc { padding-top: 1.25rem; font-size: 1.25rem; }
  .is-active .cv-trigger { gap: 1.5rem; }
  .is-active :deep(.cv-icon) { width: 2rem; height: 2rem; }
  .is-active .cv-title { font-size: 3.75rem; }
}

@media (prefers-reduced-motion: reduce) {
  .is-active .cv-trigger,
  .is-active .cv-desc { animation: none; }
  .cv-desc-wrap { transition: none; }
}

</style>