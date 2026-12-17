<script setup lang="ts">
const route = useRoute()
const backTo = computed(() => route.meta.backTo ?? '/')
const backLabel = computed(() => route.meta.backLabel ?? 'Back to home')

useSeoMeta({
  title: 'Join Clautverse',
  description: 'Everything you love, all in one place. Follow your favorites and connect with fellow fans worldwide.',
})
</script>

<template>
  <div class="relative flex min-h-dvh flex-wrap gap-6 bg-default p-6 text-default">
    <div class="flex min-w-0 flex-1 basis-[50%] flex-col px-2 py-4 lg:px-10">
      <!-- Header: back button on mobile, logo + back link on desktop -->
      <UHeader
          to="/"
          :toggle="false"
          :ui="{ root: 'static h-auto border-0 bg-transparent backdrop-blur-none', container: 'h-auto max-w-none px-0 sm:px-0 lg:px-0' }"
      >
        <template #left>
          <UButton
              :to="backTo"
              aria-label="Back to home"
              icon="i-lucide-chevron-left"
              color="neutral"
              variant="ghost"
              class="size-10 justify-center rounded-full bg-white/60 p-0 text-white backdrop-blur hover:bg-white/75 lg:hidden"
          />
          <BrandLogo class="hidden lg:block" img-class="h-8 w-auto" />
        </template>

        <template #right>
          <UButton
              :to="backTo"
              :label="backLabel"
              color="neutral"
              variant="link"
              icon="i-lucide-circle-chevron-left"
              class="hidden text-sm text-muted hover:text-brand-gold lg:inline-flex"
          />
        </template>
      </UHeader>

      <UMain class="flex min-h-0 flex-1 flex-col">
       <NuxtPage />
      </UMain>

      <UFooter
          :ui="{ root: 'border-0 bg-transparent', container: 'mx-0 max-w-114 px-0 py-0 pb-4 sm:px-0 lg:px-0 lg:justify-start', center: 'text-[13px] leading-relaxed text-muted lg:text-left' }"
      >
        <template #default>
          <p>
            If you are creating a new account,
            <ULink to="/terms" class="text-highlighted inline hover:text-brand-gold">Terms &amp; Conditions</ULink>
            and
            <ULink to="/privacy" class="text-highlighted hover:text-brand-gold">Privacy Policy</ULink>
            will apply.
          </p>
        </template>
      </UFooter>
    </div>

    <!-- Desktop-only decorative panel -->
    <aside aria-hidden="true" class="relative ml-auto hidden min-h-140 basis-[48%] overflow-hidden rounded-2xl lg:block">
      <img src="/brand/bloom-ghost.svg" alt="" class="absolute inset-[12%] size-[76%] object-contain" >
    </aside>
  </div>
</template>
