<script setup lang="ts">
// Last step before the app: pick a category and the Stars you follow (POST /api/onboarding/complete).
definePageMeta({ layout: 'app' })
useSeoMeta({ title: 'Choose your favorites · Clautverse' })

interface Category { id: string, name: string, active: boolean }
interface Talent { id: string, name: string, knownFor: string | null }

const notify = useNotify()
const loading = ref(false)

const { data: categories } = await useFetch<{ items: Category[] }>('/api/categories')
// Resume where the user stopped (GET /api/onboarding).
const { data: saved } = await useFetch<{ selections: { categoryId: string | null, talentIds: string[] } }>('/api/onboarding')

const categoryId = ref<string | undefined>(saved.value?.selections.categoryId ?? undefined)
const talentIds = ref<string[]>(saved.value?.selections.talentIds ?? [])

const { data: talents, status } = useFetch<{ items: Talent[] }>('/api/talents', {
  query: computed(() => ({ categoryId: categoryId.value })),
  immediate: !!categoryId.value,
  watch: [categoryId],
})
watch(categoryId, (_, previous) => {
  if (previous) talentIds.value = [] // a different category: its Stars are different too
})

const categoryItems = computed(() => (categories.value?.items ?? []).map(c => ({
  label: c.name,
  value: c.id,
  disabled: !c.active,
  description: c.active ? undefined : 'Coming soon',
})))
const talentItems = computed(() => (talents.value?.items ?? []).map(t => ({
  label: t.name,
  value: t.id,
  description: t.knownFor ?? undefined,
})))

async function onSubmit() {
  if (!categoryId.value || !talentIds.value.length) return
  loading.value = true
  try {
    await $fetch('/api/onboarding/complete', { method: 'POST', body: { categoryId: categoryId.value, talentIds: talentIds.value } })
    await navigateTo('/') // the guard re-checks the session: onboarding is done, so this is the feed
  }
  catch (e) {
    notify.error('Could not save your choices', e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <UContainer class="w-full max-w-2xl py-10">
    <h1 class="text-2xl font-semibold text-highlighted">
      Choose your favorites
    </h1>
    <p class="mt-2 text-muted">
      Pick a category, then the Stars you want to follow.
    </p>

    <form class="mt-8 flex flex-col gap-8" @submit.prevent="onSubmit">
      <URadioGroup v-model="categoryId" legend="Category" variant="card" :items="categoryItems" />

      <UCheckboxGroup
          v-if="categoryId"
          v-model="talentIds"
          legend="Stars"
          variant="card"
          :items="talentItems"
          :disabled="status === 'pending'"
      />

      <UButton
          type="submit"
          label="Continue"
          size="lg"
          class="self-start"
          :loading="loading"
          :disabled="!categoryId || !talentIds.length"
      />
    </form>
  </UContainer>
</template>
