<script setup lang="ts">
// Header logo. Once the splash is gone it takes the shared view-transition name, so the splash logo
// morphs into it (see AppLoader.vue). Use it for every page header so the hero handoff works everywhere.
defineProps<{ imgClass?: string }>()
const loaderDone = useState('clautverse-loader-done', () => false)
</script>

<template>
  <NuxtLink to="/" aria-label="Clautverse home">
    <img
        src="/brand/clautverse-logo.svg"
        alt="Clautverse"
        data-hero-target
        :class="imgClass"
        :style="{ viewTransitionName: loaderDone ? 'clautverse-logo' : 'none' }"
    >
  </NuxtLink>
</template>
