<script setup lang="ts">
// The right-hand panel of the focused flows: a soft brand gradient with two slowly drifting glows, the blinking ghost
// in the middle, and room for things around it (slot). `pulse` (any changing number) makes the ghost hop, so the
// panel reacts to what the fan just did. Motion is CSS transform/opacity only and is off for reduced motion.
const props = defineProps<{ pulse?: number }>()
const ghost = useTemplateRef<HTMLElement>('ghost')
watch(() => props.pulse, () => {
  const el = ghost.value
  if (!el) return
  el.classList.remove('cv-hop')
  void el.offsetWidth // restart the animation
  el.classList.add('cv-hop')
})
</script>

<template>
  <div class="absolute inset-0 bg-linear-to-br from-brand-purple/15 via-default to-brand-gold/10">
    <!-- No blur filters: radial gradients fade out by themselves, which is cheap on old phones. -->
    <div class="cv-drift absolute -top-24 -left-24 size-96 rounded-full opacity-25" style="background: radial-gradient(closest-side, var(--color-brand-purple), transparent)" />
    <div class="cv-drift absolute -right-24 -bottom-24 size-96 rounded-full opacity-20" style="background: radial-gradient(closest-side, var(--color-brand-gold), transparent); animation-delay: -7s" />
    <div ref="ghost" class="absolute inset-[22%] flex items-center justify-center">
      <img src="/brand/bloom-ghost.svg" alt="" class="size-full object-contain">
    </div>
    <slot />
  </div>
</template>
