<script setup lang="ts">
// Frame shared by every onboarding step: round back button, Skip, title and subtitle, the step body, and the
// main button pinned to the bottom. Custom because Nuxt UI has no stepper-screen layout; the buttons are UButton.
defineProps<{
  title: string
  subtitle?: string
  /** Hide the back button on the first step. */
  canGoBack?: boolean
  /** Hide Skip on a step that is required. */
  canSkip?: boolean
}>()
defineEmits<{ back: [], skip: [] }>()
</script>

<template>
  <section class="flex flex-1 flex-col" aria-labelledby="ob-title">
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

    <div class="mt-6 flex min-h-0 flex-1 flex-col">
      <slot />
    </div>

    <div class="sticky bottom-0 -mx-6 mt-4 bg-linear-to-t from-default via-default to-transparent px-6 pt-6">
      <slot name="footer" />
    </div>
  </section>
</template>
