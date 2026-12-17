<script setup lang="ts">
// Password field with a show/hide toggle (Nuxt UI "password toggle" pattern).
const model = defineModel<string>({ default: '' })
defineProps<{ placeholder?: string, autocomplete?: string }>()

const show = ref(false)
</script>

<template>
  <UInput
      v-model="model"
      :type="show ? 'text' : 'password'"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      class="w-full"
      :ui="{ trailing: 'pe-2' }"
  >
    <template #trailing>
      <UButton
          color="neutral"
          variant="link"
          size="sm"
          class="p-1"
          :ui="{ leadingIcon: 'size-5' }"
          :icon="show ? 'i-lucide-eye-off' : 'i-lucide-eye'"
          :aria-label="show ? 'Hide password' : 'Show password'"
          :aria-pressed="show"
          @click="show = !show"
      />
    </template>
  </UInput>
</template>
