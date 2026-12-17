<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'

// One step of the auth flow: title + description on top, the form in the body slot.
defineProps<{ title: string, description: string, links?: ButtonProps[] }>()
</script>

<template>
  <UPageHero
      :title="title"
      :description="description"
      :links="links"
      :ui="{
        root: 'flex flex-1 flex-col',
        // lg:grid-cols-1 fixes the column; otherwise the grid sizes it to the content and the width changes per page.
        container: 'flex-1 justify-center px-0 lg:grid-cols-1 lg:content-center lg:justify-start py-10 sm:px-0 sm:py-10 lg:px-0 lg:py-10',
        wrapper: 'w-full max-w-114',
        // Title and description keep a ~2.7:1 size ratio (tokens in main.css).
        title: 'text-title lg:text-title-lg text-left font-[600]',
        description: 'mt-3 text-lede lg:text-lede-lg text-muted text-left',
        links: 'mt-8 flex-col gap-3.5',
        body: 'mt-8',
      }"
  >
    <template #body>
      <slot />
    </template>
  </UPageHero>
</template>
