<script setup lang="ts">
useSeoMeta({ title: 'Home · Clautverse' })
const me = useSession()
</script>

<template>
  <UContainer class="py-10">
    <h1 class="text-2xl font-semibold text-highlighted">
      Welcome{{ greetingName(me) ? `, ${greetingName(me)}` : '' }}
    </h1>
    <p class="mt-2 text-muted">
      Your feed will appear here.
    </p>
  </UContainer>
</template>
