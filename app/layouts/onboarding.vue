<script setup lang="ts">
// Onboarding is a focused, one-column flow (phone-first, as in the design); on wide screens it stays a centred column.
</script>

<template>
  <div class="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-default px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-default">
    <slot />
  </div>
</template>
