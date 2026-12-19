<script setup lang="ts">
// "Unlock More!": what a guest sees when they try something that needs an account (see useAccountGate).
const { unlockOpen } = useAccountGate()
const route = useRoute()
watch(() => route.path, () => { unlockOpen.value = false })
</script>

<template>
  <UModal v-model:open="unlockOpen" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="relative flex flex-col items-center gap-3 p-8 text-center">
        <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Close"
            class="absolute top-3 right-3"
            @click="unlockOpen = false"
        />
        <img src="/favicon.png" alt="" class="size-16 rounded-2xl">
        <h2 class="text-lg font-semibold text-highlighted">
          Unlock More! ✨
        </h2>
        <p class="text-sm text-muted">
          This content is available to registered users. Sign up to continue.
        </p>
        <UButton to="/auth/sign-up" label="Create an Account" variant="brand" block class="mt-2" />
        <ULink to="/auth/sign-in" class="text-sm text-muted hover:text-highlighted">
          Already have an account? Sign in
        </ULink>
      </div>
    </template>
  </UModal>
</template>
