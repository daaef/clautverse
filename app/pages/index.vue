<script setup lang="ts">
// One address, two experiences (like Instagram): the app for a ready account, the landing page for everyone
// else. The session comes from the guard, which runs before this renders (also on the server), so the right
// one is in the HTML and no wrong one is ever sent. Never decide this in onMounted or from a client fetch.
// layout: false + <NuxtLayout> inside the page (which must not be the root element, hence the <div>).
definePageMeta({ layout: false })
const view = computed(() => homeView(useSession().value))
</script>

<template>
  <div>
    <NuxtLayout v-if="view === 'feed'" name="app">
      <HomeTabs />
    </NuxtLayout>
    <NuxtLayout v-else name="landing">
      <LandingHero />
    </NuxtLayout>
  </div>
</template>
