<script setup lang="ts">
// "How Lanes Work": opened from the info button on the lane step. Blur and fade come from the shared modal overlay.
const open = defineModel<boolean>('open', { default: false })
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="relative flex flex-col items-center gap-3 p-8 text-center">
        <UButton
            icon="i-lucide-x"
            color="neutral"
            variant="ghost"
            size="sm"
            aria-label="Close"
            class="absolute top-3 right-3"
            @click="open = false"
        />
        <img src="/brand/pop-up-logo.png" alt="" width="80" height="80" class="size-20 rounded-2xl">
        <h2 class="text-lg font-semibold text-highlighted">
          How Lanes Work 🌟
        </h2>
        <p class="text-sm text-muted">
          Pick the one lane that feels most like you. It helps shape your Clautverse experience, and you can switch your lane anytime from Settings.
        </p>
      </div>
    </template>
  </UModal>
</template>
