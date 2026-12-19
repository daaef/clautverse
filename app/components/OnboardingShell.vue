<script setup lang="ts">
// Frame shared by every onboarding step: round back button, Skip, title and subtitle, the step body, and the
// main button pinned to the bottom. Custom because Nuxt UI has no stepper-screen layout; the buttons are UButton.
const props = defineProps<{
  title: string
  subtitle?: string
  /** Hide the back button on the first step. */
  canGoBack?: boolean
  /** Hide Skip on a step that is required. */
  canSkip?: boolean
  /** One short line on what this step does for the fan (and what skipping does). */
  hint?: string
  /** Which step this is (1-based) and how many there are: shows a progress bar on wide screens. */
  step?: number
  steps?: number
}>()
defineEmits<{ back: [], skip: [] }>()
</script>

<template>
  <!-- Phone: the page scrolls and the button is pinned. Desktop: a fixed-height column, so the list scrolls and the button stays under it. -->
  <section class="flex flex-1 flex-col lg:h-[min(44rem,calc(100dvh-9rem))] lg:flex-none" aria-labelledby="ob-title">
    <div
        v-if="props.step && props.steps"
        class="mb-6 hidden gap-1.5 lg:flex"
        role="progressbar"
        :aria-valuenow="props.step"
        :aria-valuemin="1"
        :aria-valuemax="props.steps"
        :aria-label="`Step ${props.step} of ${props.steps}`"
    >
      <span
          v-for="n in props.steps"
          :key="n"
          class="h-1 flex-1 rounded-full transition-colors duration-300"
          :class="n <= props.step ? 'bg-linear-to-r from-brand-purple to-brand-gold' : 'bg-elevated'"
      />
    </div>
    <div class="flex h-10 items-center justify-between">
      <UButton
          v-if="canGoBack"
          icon="i-cv-back"
          color="neutral"
          variant="soft"
          class="size-10 justify-center rounded-full p-0"
          aria-label="Back"
          @click="$emit('back')"
      />
      <span v-else aria-hidden="true" />
      <UButton
          v-if="canSkip"
          label="Skip"
          color="neutral"
          variant="link"
          class="font-semibold text-highlighted"
          @click="$emit('skip')"
      />
    </div>

    <h1 id="ob-title" class="mt-8 text-3xl leading-tight font-semibold text-highlighted">
      {{ title }}
    </h1>
    <p v-if="subtitle" class="mt-3 text-sm text-muted">
      {{ subtitle }}
    </p>
    <p v-if="hint" class="mt-2 flex items-center gap-1.5 text-xs font-medium text-brand-purple">
      <UIcon name="i-lucide-sparkles" class="size-3.5 shrink-0" aria-hidden="true" />
      {{ hint }}
    </p>

    <div class="mt-6 flex min-h-0 flex-1 flex-col lg:-mx-1 lg:overflow-y-auto lg:px-1">
      <slot />
    </div>

    <div class="sticky bottom-0 -mx-6 mt-4 bg-linear-to-t from-default via-default to-transparent px-6 pt-6 lg:static lg:mx-0 lg:bg-none lg:px-0 lg:pt-4">
      <slot name="footer" />
    </div>
  </section>
</template>
