<script setup lang="ts">
// The 6-digit code boxes shared by the verify and reset-password steps.
const model = defineModel<(number | undefined)[]>({ default: () => [] })
defineProps<{ disabled?: boolean, error?: boolean }>()
defineEmits<{ complete: [digits: (number | undefined)[]] }>()
</script>

<template>
  <UPinInput
      v-model="model"
      :length="6"
      type="number"
      otp
      autofocus
      size="xl"
      placeholder="○"
      :disabled="disabled"
      :highlight="error"
      :color="error ? 'error' : 'primary'"
      @complete="$emit('complete', $event)"
  />
</template>
