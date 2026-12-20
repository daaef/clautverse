<script setup lang="ts">
// Title row for pages opened from the More menu: a round back button, the title, and room on the right (slot).
defineProps<{ title: string, backTo?: string }>()
const router = useRouter()
function back(to?: string) {
  if (to) navigateTo(to)
  else if (import.meta.client && window.history.length > 1) router.back()
  else navigateTo('/more')
}
</script>

<template>
  <header class="mb-5 flex items-center gap-3">
    <UButton icon="i-cv-back" color="neutral" variant="soft" class="size-10 shrink-0 justify-center rounded-full p-0" aria-label="Back" @click="back(backTo)" />
    <h1 class="flex-1 truncate text-xl font-semibold text-highlighted">
      {{ title }}
    </h1>
    <slot />
  </header>
</template>
