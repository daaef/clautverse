<script setup lang="ts">
// A one-time burst of confetti (CSS only). Mount it when the moment happens; each piece flies out once and fades.
// Colours are the brand ones. Nothing here runs for people who prefer reduced motion.
const COLORS = ['bg-brand-purple', 'bg-brand-gold', 'bg-primary', 'bg-secondary']
const pieces = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2 + (i % 3) * 0.2
  const dist = 90 + (i % 4) * 30
  return {
    color: COLORS[i % COLORS.length],
    style: {
      '--x': `${Math.round(Math.cos(angle) * dist)}px`,
      '--y': `${Math.round(Math.sin(angle) * dist - 30)}px`,
      '--r': `${(i % 2 ? 1 : -1) * (180 + i * 20)}deg`,
      'animationDelay': `${(i % 5) * 30}ms`,
    },
  }
})
</script>

<template>
  <div class="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden" aria-hidden="true">
    <span
        v-for="(p, i) in pieces"
        :key="i"
        class="absolute top-1/3 left-1/2 h-2.5 w-1.5 rounded-xs opacity-0"
        :class="p.color"
        :style="{ ...p.style, animation: 'cv-confetti 1.3s ease-out forwards', animationDelay: p.style.animationDelay }"
    />
  </div>
</template>
