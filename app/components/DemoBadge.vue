<script setup lang="ts">
// DEMO MODE (temporary): always-visible flag while the demo code endpoint is active. Remove before launch.
const demo = useRuntimeConfig().public.demoMode
</script>

<template>
  <UTooltip v-if="demo" text="Demo mode: verification codes are available at /api/demo/codes. Not for real users.">
    <UBadge
        label="Demo mode"
        color="warning"
        variant="solid"
        icon="i-lucide-flask-conical"
        class="fixed bottom-4 left-4 z-50 rounded-full"
    />
  </UTooltip>
</template>
