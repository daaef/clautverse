<script setup lang="ts">
// The frame for focused flows (onboarding, joining a community): the same split as the sign-in pages.
// Phone: one column (as in the design). Desktop (lg): content on the left, a decorative panel on the right (`aside` slot).
</script>

<template>
  <div class="relative flex min-h-dvh bg-default text-default lg:gap-6 lg:p-6">
    <div class="flex min-w-0 flex-1 flex-col px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] lg:basis-1/2 lg:px-10 lg:py-4">
      <BrandLogo class="hidden lg:block" img-class="h-8 w-auto" />
      <div class="mx-auto flex w-full max-w-md flex-1 flex-col lg:mx-0 lg:justify-center">
        <slot />
      </div>
    </div>
    <aside aria-hidden="true" class="relative hidden min-h-140 basis-[48%] overflow-hidden rounded-2xl lg:block">
      <slot name="aside" />
    </aside>
  </div>
</template>
