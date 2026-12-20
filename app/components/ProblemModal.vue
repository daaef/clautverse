<script setup lang="ts">
// The shared problem pop-up (see useProblem): what failed, and a button back to where the person was.
const { state, close } = useProblem()
const open = computed({ get: () => state.value.open, set: (value: boolean) => { if (!value) close() } })

function goBack() {
  const to = state.value.backTo
  close()
  if (to) void navigateTo(to)
  else if (import.meta.client && window.history.length > 1) useRouter().back()
}
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="relative flex flex-col items-center gap-3 p-8 text-center" role="alertdialog" aria-labelledby="problem-title" aria-describedby="problem-text">
        <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="Close" class="absolute top-3 right-3" @click="close" />
        <UIcon name="i-lucide-circle-alert" class="size-10 text-error" aria-hidden="true" />
        <h2 id="problem-title" class="text-lg font-semibold text-highlighted">
          {{ state.title }}
        </h2>
        <p id="problem-text" class="text-sm text-muted">
          {{ state.message }}
        </p>
        <UButton label="Go back" variant="brand" block class="mt-2" @click="goBack" />
      </div>
    </template>
  </UModal>
</template>
