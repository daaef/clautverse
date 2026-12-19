<script setup lang="ts">
const notify = useNotify()
const session = useSession()
const signingOut = ref(false)

async function signOut() {
  signingOut.value = true
  try {
    await useAuthClient().signOut()
    session.value = null
    // Full reload on purpose: nothing from the signed-in app stays in memory or in the back/forward cache.
    window.location.assign('/')
  }
  catch (e) {
    notify.error('Could not sign you out', e)
    signingOut.value = false
  }
}
</script>

<template>
  <div class="flex min-h-dvh flex-col bg-default text-default">
    <UHeader to="/" :toggle="false">
      <template #left>
        <BrandLogo img-class="h-6 w-auto lg:h-8" />
      </template>
      <template #right>
        <UButton
            label="Sign out"
            icon="i-lucide-log-out"
            color="neutral"
            variant="ghost"
            :loading="signingOut"
            @click="signOut"
        />
      </template>
    </UHeader>

    <UMain class="flex min-h-0 flex-1 flex-col">
      <slot />
    </UMain>
  </div>
</template>
