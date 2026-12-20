<script setup lang="ts">
// Privacy Policy. The full legal text comes from the Clautverse team; until then this page says so plainly.
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Privacy Policy · Clautverse' })
</script>

<template>
  <div>
    <PageHeader title="Privacy Policy" back-to="/" />
    <div class="rounded-xl bg-elevated p-4 text-sm text-muted ring ring-default">
      <p class="font-semibold text-highlighted">
        Draft: waiting for the final text
      </p>
      <p class="mt-2">
        The final Privacy Policy is being prepared by the Clautverse team and will be published here before launch.
        Until then, questions are welcome through <NuxtLink to="/feedback" class="text-highlighted underline">Send Feedback</NuxtLink>.
      </p>
    </div>
  </div>
</template>
