<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'

useSeoMeta({
  title: 'Join Clautverse',
  description: 'Everything you love, all in one place. Follow your favorites and connect with fellow fans worldwide.',
})

const links = [
  { label: 'Create an Account', to: '/auth/sign-up', variant: 'brand', class: 'w-full' },
  { label: 'Sign In', to: '/auth/sign-in', variant: 'brand-outline', class: 'w-full' },
] satisfies ButtonProps[]
</script>

<template>
  <AuthStep
      title="Make Your Presence Known"
      description="Everything you love, all in one place. Follow your favorites and connect with fellow fans worldwide."
      :links="links"
  />
</template>
