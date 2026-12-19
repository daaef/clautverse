<script setup lang="ts">
// A pill you toggle (interests, countries). Custom: Nuxt UI has no toggle pill with this selected look.
// States: default, hover, focus-visible (ring), selected (brand gradient), disabled (dimmed, not clickable).
defineProps<{ selected?: boolean, disabled?: boolean }>()
</script>

<template>
  <button
      type="button"
      :disabled="disabled"
      :aria-pressed="selected"
      class="inline-flex h-11 items-center gap-2 rounded-full px-4 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none"
      :class="[
        selected ? 'cv-pop bg-linear-to-r from-brand-purple to-brand-gold text-white' : 'bg-elevated text-highlighted',
        disabled ? 'cursor-not-allowed opacity-40' : !selected && 'hover:bg-accented',
      ]"
  >
    <slot />
  </button>
</template>
