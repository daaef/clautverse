<script setup lang="ts">
definePageMeta({
  backTo: '/auth/sign-up',
  backLabel: 'Back',
  middleware: 'pending-email',
})
useSeoMeta({ title: 'Verify Account · Clautverse' })

const pendingEmail = useAuthPendingEmail()
const code = ref<(number | undefined)[]>([])
const error = ref('')
const loading = ref(false)
const verified = ref(false)
const { remaining: cooldown, start: startCooldown } = useCooldown()
const notify = useNotify()
onMounted(startCooldown) // a code was just sent by the previous step

async function verify(digits: (number | undefined)[]) {
  error.value = ''
  loading.value = true
  const { error: err } = await useAuthClient().emailOtp.verifyEmail({ email: pendingEmail.value, otp: digits.join('') })
  loading.value = false
  if (err) {
    error.value = parseApiError(err).message
    code.value = []
    return
  }
  verified.value = true
}

async function resend() {
  const { error: err } = await useAuthClient().emailOtp.sendVerificationOtp({ email: pendingEmail.value, type: 'email-verification' })
  if (err) {
    notify.error('Could not resend the code', err)
    return
  }
  error.value = ''
  code.value = []
  startCooldown()
  notify.success('Code sent', 'Check your inbox for a new code.')
}

async function next() {
  pendingEmail.value = ''
  await navigateTo('/auth/complete-profile')
}
</script>

<template>
  <AuthStep title="Verify Account" description="We sent a 6 digit code to your email">
    <div class="flex flex-col gap-3.5">
      <UFormField label="Email Address" :error="error || undefined">
        <p class="mb-3 text-sm text-highlighted">
          {{ pendingEmail }}
        </p>
        <AuthCodeInput v-model="code" :disabled="loading" :error="!!error" @complete="verify" />
      </UFormField>

      <UButton
          label="Verify"
          variant="brand"
          class="mt-2 w-full"
          :loading="loading"
          :disabled="code.length < 6"
          @click="verify(code)"
      />

      <AuthResend :cooldown="cooldown" @resend="resend" />
    </div>

    <UModal
        v-model:open="verified"
        :dismissible="false"
        :close="false"
        title="You're Verified! 🎉"
        description="Your verification was successful. Let's continue."
    >
      <template #footer>
        <UButton label="Continue" variant="brand" class="w-full" @click="next" />
      </template>
    </UModal>
  </AuthStep>
</template>
