<script setup lang="ts">
// One Star in the "Pick your Fave" grid: a tall photo tile with the name on it and a check badge when picked.
// When something else is picked the unpicked tiles dim (`dim`), as in the design.
defineProps<{ name: string, imageUrl?: string | null, selected?: boolean, dim?: boolean }>()
defineEmits<{ toggle: [] }>()
</script>

<template>
  <button
      type="button"
      :aria-pressed="selected"
      class="relative aspect-3/4 overflow-hidden rounded-full focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      @click="$emit('toggle')"
  >
    <AppImage :src="imageUrl" :alt="name" class="absolute inset-0" />
    <span class="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-transparent" aria-hidden="true" />
    <span
        class="absolute inset-0 bg-default/60 transition-opacity"
        :class="dim && !selected ? 'opacity-100' : 'opacity-0'"
        aria-hidden="true"
    />
    <span class="absolute inset-x-1 bottom-6 text-center text-xs leading-tight font-semibold text-white">{{ name }}</span>
    <span
        v-if="selected"
        class="cv-pop absolute top-4 right-5 grid size-5 place-items-center rounded-full bg-brand-purple text-white"
        aria-hidden="true"
    >
      <UIcon name="i-lucide-check" class="size-3" />
    </span>
  </button>
</template>
