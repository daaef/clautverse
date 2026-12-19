<script setup lang="ts">
// Help & Support: short answers to the questions people ask most, and the way to reach us.
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Help & Support · Clautverse' })

const items = [
  { label: 'What is a lane?', content: 'When you join a community you pick the kind of fan you are. It shapes your experience there, and you can switch it any time from Settings.' },
  { label: 'What are Originals?', content: 'The first 100 fans to join a community are its Originals. They get a permanent number and can read the Star\'s Originals-only posts. Leaving gives the number up for good.' },
  { label: 'Why is my post waiting for review?', content: 'Every post is checked automatically, and a community can also ask its Star or moderators to approve posts first. You will be told when it is decided.' },
  { label: 'How do live watches work?', content: 'A live watch is a link to something people are watching together, like a match or a show. We do not host the stream, so Watch opens the host\'s own page. Links from fans are reviewed before they show.' },
  { label: 'How do I stay signed in?', content: 'Keep "Keep me signed in" ticked when you sign in and you stay signed in for 30 days after your last visit. Untick it on a shared device.' },
  { label: 'How do I delete my account?', content: 'Open More, then Delete Account. Your account is removed after 30 days, and signing in again before then cancels it.' },
]
</script>

<template>
  <div>
    <PageHeader title="Help & Support" />
    <UAccordion :items="items" type="single" collapsible />
    <div class="mt-6 rounded-xl bg-elevated p-4 text-center ring ring-default">
      <p class="font-semibold text-highlighted">
        Still stuck?
      </p>
      <p class="mt-1 text-sm text-muted">
        Tell us what happened and we will get back to you.
      </p>
      <UButton to="/feedback" label="Send Feedback" variant="brand" size="sm" class="mt-3 h-9 px-6 text-sm lg:h-9" />
    </div>
  </div>
</template>
