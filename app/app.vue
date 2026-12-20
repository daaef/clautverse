<script setup lang="ts">
// Sets the docs theme class before first paint (prevents a light/dark flash).
// Default: dark; user choice persists in localStorage.
useHead({
  link: [{ rel: 'icon', type: 'image/png', href: '/favicon.png' }],
  script: [{
    innerHTML: `try{if(localStorage.getItem('clautverse-docs-theme')==='light')document.documentElement.classList.add('docs-light')}catch(e){}`,
  }],
})

// Multicoloured bar made from the theme tokens (no hard-coded colours).
const navigationBarColor = 'linear-gradient(to right, var(--ui-primary), var(--ui-secondary), var(--ui-warning), var(--ui-success))'
</script>

<template>
  <UApp>
    <NuxtRouteAnnouncer />
    <AppLoader />
    <!-- Navigation progress bar. The first-load preloader above stays as is; this only runs on route changes. -->
    <NuxtLoadingIndicator
      :color="navigationBarColor"
      :error-color="`var(--ui-error)`"
      :height="3"
      :throttle="0"
    />
    <DemoBadge />
    <ProblemModal />
    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
