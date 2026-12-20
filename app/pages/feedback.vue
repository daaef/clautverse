<script setup lang="ts">
// Send Feedback: an idea, a problem, or anything else. Read by the Clautverse team.
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Send Feedback · Clautverse' })

const notify = useNotify()
const kind = ref<'idea' | 'problem' | 'other'>('idea')
const message = ref('')
const sending = ref(false)
const kinds = [{ label: 'An idea', value: 'idea' }, { label: 'A problem', value: 'problem' }, { label: 'Something else', value: 'other' }]

async function send() {
  sending.value = true
  try {
    await $fetch('/api/feedback', { method: 'POST', body: { kind: kind.value, message: message.value.trim() } })
    message.value = ''
    notify.success('Thank you', 'We read every message.')
    await navigateTo('/more')
  }
  catch (e) {
    notify.error('Could not send your feedback', e)
  }
  finally {
    sending.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Send Feedback" />
    <form class="flex flex-col gap-4" @submit.prevent="send">
      <UFormField label="What is it about?">
        <URadioGroup v-model="kind" :items="kinds" orientation="horizontal" variant="card" />
      </UFormField>
      <UFormField label="Your message" :help="`${message.length} / 1000`">
        <UTextarea v-model="message" :rows="6" :maxlength="1000" placeholder="Tell us what you think" class="w-full" />
      </UFormField>
      <UButton type="submit" label="Send" variant="brand" block class="h-12 lg:h-12" :loading="sending" :disabled="message.trim().length < 5" />
    </form>
  </div>
</template>
