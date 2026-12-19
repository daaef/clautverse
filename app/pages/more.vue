<script setup lang="ts">
// More: your account card, "Become a Rising Star", settings and help links, sign out, delete account.
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'More · Clautverse' })

const session = useSession()
const notify = useNotify()
const { account, info } = useMoreLinks()
const { data: me } = useFetch<{ roles: string[], avatarUrl: string | null, displayName: string | null, username: string | null, email: string }>('/api/me', { lazy: true, key: 'more-me' })
const isStar = computed(() => me.value?.roles.includes('talent') ?? false)

async function signOut() {
  try {
    await useAuthClient().signOut()
    session.value = null
    // Full reload on purpose: nothing from the signed-in app stays in memory or in the back/forward cache.
    window.location.assign('/')
  }
  catch (e) {
    notify.error('Could not sign you out', e)
  }
}

// Delete account: asks for the password, then schedules deletion (30 days' grace; signing in again cancels it).
const deleteOpen = ref(false)
const password = ref('')
const deleting = ref(false)
async function deleteAccount() {
  deleting.value = true
  try {
    await $fetch('/api/me', { method: 'DELETE', body: { password: password.value } })
    window.location.assign('/')
  }
  catch (e) {
    notify.error('Could not delete the account', e)
    deleting.value = false
  }
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex items-center justify-between">
      <h1 class="text-3xl font-semibold text-highlighted">
        More
      </h1>
      <UButton icon="i-lucide-log-out" color="neutral" variant="soft" class="size-10 justify-center rounded-full p-0" aria-label="Sign out" @click="signOut" />
    </div>

    <NuxtLink to="/settings/profile" class="flex items-center gap-3 rounded-xl bg-elevated p-3 ring ring-default">
      <UAvatar :src="me?.avatarUrl ?? undefined" icon="i-cv-profile" size="xl" />
      <span class="min-w-0 flex-1">
        <span class="block truncate font-semibold text-highlighted">{{ me?.displayName ?? (me?.username ? `@${me.username}` : 'Your account') }}</span>
        <span class="block truncate text-xs text-muted">{{ me?.email }}</span>
      </span>
      <UIcon name="i-lucide-chevron-right" class="size-5 text-muted" aria-hidden="true" />
    </NuxtLink>

    <NuxtLink v-if="!isStar" to="/apply" class="flex items-center gap-3 rounded-xl bg-elevated p-3 ring ring-default">
      <img src="/art/become-a-rising-star.svg" alt="" width="64" height="64" class="size-16 shrink-0" loading="lazy">
      <span class="min-w-0 flex-1">
        <span class="block font-semibold text-highlighted">Become a Rising Star</span>
        <span class="block text-xs text-muted">Create your Rising Star account and grow your fanbase.</span>
      </span>
      <UButton label="Apply" size="sm" color="success" class="pointer-events-none rounded-full" tabindex="-1" />
    </NuxtLink>

    <ul class="divide-y divide-default">
      <li v-for="l in [...account, ...info]" :key="l.to">
        <NuxtLink :to="l.to" class="flex items-center gap-3 py-4 text-sm hover:text-highlighted">
          <UIcon :name="l.icon" class="size-5 shrink-0" aria-hidden="true" />
          {{ l.label }}
          <UIcon name="i-lucide-chevron-right" class="ml-auto size-4 text-muted" aria-hidden="true" />
        </NuxtLink>
      </li>
    </ul>

    <UButton icon="i-lucide-user-x" label="Delete Account" color="error" block class="mt-2 rounded-full" @click="deleteOpen = true" />

    <UModal v-model:open="deleteOpen" title="Delete your account?" :ui="{ content: 'max-w-sm rounded-2xl' }">
      <template #body>
        <form class="flex flex-col gap-3" @submit.prevent="deleteAccount">
          <p class="text-sm text-muted">
            Your account is scheduled for deletion and removed after 30 days. Signing in again before then cancels it. Enter your password to confirm.
          </p>
          <UInput v-model="password" type="password" autocomplete="current-password" placeholder="Password" class="w-full" />
          <UButton type="submit" label="Delete my account" color="error" block :loading="deleting" :disabled="!password" />
        </form>
      </template>
    </UModal>
  </div>
</template>
