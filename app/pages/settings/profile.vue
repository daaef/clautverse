<script setup lang="ts">
// Manage Profile: display name and username (the API limits a username change to once every 30 days). The email is shown, not edited.
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Manage Profile · Clautverse' })

const session = useSession()
const notify = useNotify()
const { data: me, refresh } = await useFetch<{ displayName: string | null, username: string | null, email: string }>('/api/me', { key: 'settings-me' })
const displayName = ref(me.value?.displayName ?? '')
const username = ref(me.value?.username ?? '')
const saving = ref(false)
const changed = computed(() => displayName.value.trim() !== (me.value?.displayName ?? '') || username.value.trim().toLowerCase() !== (me.value?.username ?? ''))

async function save() {
  saving.value = true
  try {
    const body: Record<string, string> = {}
    if (displayName.value.trim() !== (me.value?.displayName ?? '')) body.displayName = displayName.value.trim()
    if (username.value.trim().toLowerCase() !== (me.value?.username ?? '')) body.username = username.value.trim()
    await $fetch('/api/me', { method: 'PATCH', body })
    await refresh()
    if (session.value) session.value = { ...session.value, displayName: me.value?.displayName ?? null, username: me.value?.username ?? null }
    notify.success('Profile saved')
  }
  catch (e) {
    notify.error('Could not save your profile', e)
  }
  finally {
    saving.value = false
  }
}
</script>

<template>
  <div>
    <PageHeader title="Manage Profile" />
    <form class="flex flex-col gap-4" @submit.prevent="save">
      <UFormField label="Name" help="Shown on your posts and in greetings.">
        <UInput v-model="displayName" :maxlength="50" class="w-full" />
      </UFormField>
      <UFormField label="Username" help="3 to 30 letters, numbers or underscores. You can change it once every 30 days.">
        <UInput v-model="username" :maxlength="30" autocomplete="username" class="w-full">
          <template #leading>
            <span class="text-muted">@</span>
          </template>
        </UInput>
      </UFormField>
      <UFormField label="Email">
        <UInput :model-value="me?.email" disabled class="w-full" />
      </UFormField>
      <UButton type="submit" label="Save" variant="brand" block class="h-12 lg:h-12" :loading="saving" :disabled="!changed" />
    </form>
  </div>
</template>
