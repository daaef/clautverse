<script setup lang="ts">
// For focused flows (onboarding, joining a community): one column, phone-first as in the design, and still a centred column on wide screens.
</script>

<template>
  <div class="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-default px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-default">
    <slot />
  </div>
</template>
