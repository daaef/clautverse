<script setup lang="ts">
// "Welcome Aboard!": shown when onboarding finishes. Closing it (button or X) goes to Home; it cannot be left open
// on the finished onboarding page. Backdrop blur and fade come from the shared modal overlay in app.config.ts.
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ done: [] }>()
// Setting `open` from code does not fire the modal's own update event, so closing says "done" itself.
function close() {
  open.value = false
  emit('done')
}
</script>

<template>
  <UModal
      v-model:open="open"
      :dismissible="false"
      :ui="{ content: 'max-w-sm rounded-2xl' }"
  >
    <template #content>
      <div class="relative flex flex-col items-center gap-3 p-8 text-center">
        <ConfettiBurst />
        <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Close"
            class="absolute top-3 right-3"
            @click="close"
        />
        <img src="/favicon.png" alt="" class="cv-hop size-16 rounded-2xl">
        <h2 class="text-lg font-semibold text-highlighted">
          Welcome Aboard! 🌟
        </h2>
        <p class="text-sm text-muted">
          Your profile is ready, your communities are waiting, and your next favorite conversation starts now.
        </p>
        <UButton label="Go to Home" variant="brand" block class="mt-2" @click="close" />
      </div>
    </template>
  </UModal>
</template>
