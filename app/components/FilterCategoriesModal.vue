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
        <InterestPicker :categories="categories" :selected="draft ? [draft] : []" @toggle="toggle" />
        <UButton label="Apply Filter" variant="brand" block @click="apply" />
      </div>
    </template>
  </UModal>
</template>
