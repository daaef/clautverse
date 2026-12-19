<script setup lang="ts">
// Become a Rising Star: apply for a Star account (a community of your own). An admin reviews it.
import type { OnboardingCategory } from '~/types/onboarding'

definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Become a Rising Star · Clautverse' })

const notify = useNotify()
const { data: categories } = useFetch<{ items: OnboardingCategory[] }>('/api/categories', { lazy: true })
const { data: mine, refresh } = useFetch<{ items: { id: string, status: string, displayName: string }[] }>('/api/talent-applications/me', { query: { limit: 1 }, lazy: true, key: 'my-application' })
const latest = computed(() => mine.value?.items[0] ?? null)

const categoryId = ref<string | undefined>()
const displayName = ref('')
const bio = ref('')
const link = ref('')
const sending = ref(false)
const open = computed(() => (categories.value?.items ?? []).filter(c => c.active).map(c => ({ label: c.name, value: c.id })))
const canSend = computed(() => !!categoryId.value && displayName.value.trim().length >= 2 && (!link.value || /^https:\/\/\S+$/.test(link.value.trim())) && !sending.value)

async function send() {
  sending.value = true
  try {
    await $fetch('/api/talent-applications', {
      method: 'POST',
      body: { categoryId: categoryId.value, displayName: displayName.value.trim(), bio: bio.value.trim(), links: link.value.trim() ? [link.value.trim()] : [] },
    })
    notify.success('Application sent', 'We will let you know once it is reviewed.')
    await refresh()
  }
  catch (e) {
    notify.error('Could not send your application', e)
  }
  finally {
    sending.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Become a Rising Star" />
    <div class="mb-5 flex items-center gap-3">
      <img src="/art/become-a-rising-star.svg" alt="" width="80" height="80" class="size-20 shrink-0">
      <p class="text-sm text-muted">
        Create your Rising Star account and grow your fanbase. Tell us who you are and we will review your application.
      </p>
    </div>

    <UAlert
        v-if="latest?.status === 'pending'"
        color="info"
        variant="subtle"
        title="Your application is being reviewed"
        description="We will tell you as soon as there is a decision."
    />
    <form v-else class="flex flex-col gap-4" @submit.prevent="send">
      <UAlert v-if="latest?.status === 'declined'" color="neutral" variant="subtle" title="Your last application was not accepted" description="You can apply again with more detail." />
      <UFormField label="Your category">
        <USelect v-model="categoryId" :items="open" placeholder="Pick one" class="w-full" />
      </UFormField>
      <UFormField label="Name fans will see">
        <UInput v-model="displayName" :maxlength="60" class="w-full" />
      </UFormField>
      <UFormField label="About you" help="Where fans know you from.">
        <UTextarea v-model="bio" :rows="4" :maxlength="1000" class="w-full" />
      </UFormField>
      <UFormField label="A link that shows it's you (https)" :error="link && !/^https:\/\/\S+$/.test(link.trim()) ? 'Use a full https link' : false">
        <UInput v-model="link" type="url" placeholder="https://" class="w-full" />
      </UFormField>
      <UButton type="submit" label="Send application" variant="brand" block class="h-12 lg:h-12" :loading="sending" :disabled="!canSend" />
    </form>
  </div>
</template>
