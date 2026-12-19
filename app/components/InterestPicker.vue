<script setup lang="ts">
// The interest chips, in two groups so fans can tell at a glance what is open: "Open now" (pick them) and
// "Coming soon" (tap one to be told when it opens). Used by onboarding and the Filter Categories pop-up
// (where Coming soon chips are only shown, not tappable: `notifiable` is off).
import type { OnboardingCategory } from '~/types/onboarding'

const props = defineProps<{
  categories: OnboardingCategory[]
  selected: string[]
  notify?: string[]
  notifiable?: boolean
}>()
const emit = defineEmits<{ toggle: [id: string], toggleNotify: [id: string] }>()

const open = computed(() => props.categories.filter(c => c.active))
const soon = computed(() => props.categories.filter(c => !c.active))
const iconFor = (slug: string) => CATEGORY_ICONS[slug] ?? 'i-lucide-star'
</script>

<template>
  <div class="flex flex-col gap-5">
    <div v-if="open.length" class="flex flex-wrap gap-3">
      <ChoiceChip
          v-for="(c, i) in open"
          :key="c.id"
          class="cv-rise"
          :style="{ '--i': i }"
          :selected="selected.includes(c.id)"
          @click="emit('toggle', c.id)"
      >
        <UIcon :name="iconFor(c.slug)" class="size-5" />
        {{ c.name }}
      </ChoiceChip>
    </div>

    <section v-if="soon.length" aria-labelledby="soon-title">
      <p id="soon-title" class="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
        Coming soon<template v-if="notifiable"> · tap to be told when it opens</template>
      </p>
      <div class="flex flex-wrap gap-3">
        <ChoiceChip
            v-for="(c, i) in soon"
            :key="c.id"
            class="cv-rise"
            :style="{ '--i': open.length + i }"
            :selected="notify?.includes(c.id)"
            :disabled="!notifiable"
            @click="emit('toggleNotify', c.id)"
        >
          <UIcon :name="notify?.includes(c.id) ? 'i-lucide-bell-ring' : iconFor(c.slug)" class="size-5" />
          {{ c.name }}
        </ChoiceChip>
      </div>
    </section>
  </div>
</template>
