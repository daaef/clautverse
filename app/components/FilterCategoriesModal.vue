<script setup lang="ts">
// "Filter Categories" pop-up: pick one category (or none) and apply. Categories that are not open yet are dimmed.
// The pill look is the same one onboarding uses (ChoiceChip). Backdrop blur and fade come from the shared modal overlay.
import type { OnboardingCategory } from '~/types/onboarding'

const open = defineModel<boolean>('open', { default: false })
const selected = defineModel<string | null>('selected', { default: null })
defineProps<{ categories: OnboardingCategory[] }>()

// Edits stay in the pop-up until "Apply Filter"; closing discards them.
const draft = ref<string | null>(selected.value)
watch(open, (value) => { if (value) draft.value = selected.value })
const toggle = (id: string) => { draft.value = draft.value === id ? null : id }
function apply() {
  selected.value = draft.value
  open.value = false
}
const iconFor = (slug: string) => CATEGORY_ICONS[slug] ?? 'i-lucide-star'
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="flex flex-col gap-5 p-6">
        <div class="flex items-center justify-between">
          <h2 class="text-lg font-semibold text-highlighted">
            Filter Categories
          </h2>
          <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="Close" @click="open = false" />
        </div>
        <div class="flex flex-wrap gap-3">
          <ChoiceChip
              v-for="c in categories"
              :key="c.id"
              :selected="draft === c.id"
              :disabled="!c.active"
              :title="c.active ? undefined : 'Coming soon'"
              @click="toggle(c.id)"
          >
            <UIcon :name="iconFor(c.slug)" class="size-5" />
            {{ c.name }}
          </ChoiceChip>
        </div>
        <UButton label="Apply Filter" variant="brand" block @click="apply" />
      </div>
    </template>
  </UModal>
</template>
