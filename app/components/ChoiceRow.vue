<script setup lang="ts">
// A full-width row you pick one of (shows, seasons), with a radio dot on the right. A real radio input sits inside
// the label, so keyboard and screen readers get a normal radio group (give every row in a list the same `name`).
// Custom: URadioGroup's card variant cannot hold an image and two lines the way the design has it.
defineProps<{ name: string, value: string, selected?: boolean }>()
defineEmits<{ select: [] }>()
</script>

<template>
  <label
      class="flex cursor-pointer items-center gap-3 rounded-xl border p-3 transition-colors focus-within:ring-2 focus-within:ring-primary"
      :class="selected ? 'border-brand-gold/60 bg-brand-purple/10' : 'border-transparent bg-elevated hover:bg-accented'"
  >
    <slot />
    <input type="radio" class="sr-only" :name="name" :value="value" :checked="selected" @change="$emit('select')">
    <span
        class="ml-auto grid size-5 shrink-0 place-items-center rounded-full border-2"
        :class="selected ? 'border-brand-gold' : 'border-muted'"
        aria-hidden="true"
    >
      <span v-if="selected" class="cv-pop size-2.5 rounded-full bg-brand-gold" />
    </span>
  </label>
</template>
