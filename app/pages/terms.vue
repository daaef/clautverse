<script setup lang="ts">
// Terms of Service. The full legal text comes from the Clautverse team; until then this page says so plainly.
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Terms of Service · Clautverse' })
</script>

<template>
  <div>
    <PageHeader title="Terms of Service" back-to="/" />
    <div class="rounded-xl bg-elevated p-4 text-sm text-muted ring ring-default">
      <p class="font-semibold text-highlighted">
        Draft: waiting for the final text
      </p>
      <p class="mt-2">
        The final Terms of Service is being prepared by the Clautverse team and will be published here before launch.
        Until then, questions are welcome through <NuxtLink to="/feedback" class="text-highlighted underline">Send Feedback</NuxtLink>.
      </p>
    </div>
  </div>
</template>
