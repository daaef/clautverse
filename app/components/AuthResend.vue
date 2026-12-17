<script setup lang="ts">
// "Didn't get a code? Resend" with a cooldown (seconds left, from useCooldown).
defineProps<{ cooldown: number }>()
defineEmits<{ resend: [] }>()
</script>

<template>
  <p class="text-center text-sm text-muted">
    Didn't get a code?
    <UButton
        variant="link"
        color="neutral"
        size="sm"
        class="p-0 text-highlighted hover:text-brand-gold"
        :disabled="cooldown > 0"
        :label="cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend code'"
        @click="$emit('resend')"
    />
  </p>
</template>
