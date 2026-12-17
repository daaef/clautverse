<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({
  backTo: '/auth/forgot-password',
  backLabel: 'Back',
  pendingEmailRedirect: '/auth/forgot-password',
  middleware: 'pending-email',
})
useSeoMeta({ title: 'Reset Password · Clautverse' })

const schema = z.object({
  code: z.array(z.number(), 'Enter the 6 digit code').length(6, 'Enter the 6 digit code'),
  ...passwordPairShape,
}).refine(passwordsMatch, passwordsMismatch)

type Schema = z.output<typeof schema>

const state = reactive<{ code: (number | undefined)[], password: string, confirmPassword: string }>({ code: [], password: '', confirmPassword: '' })
const valid = computed(() => schema.safeParse(state).success)
const loading = ref(false)
const form = useTemplateRef('form')
const notify = useNotify()
const pendingEmail = useAuthPendingEmail()
const { remaining: cooldown, start: startCooldown } = useCooldown()
onMounted(startCooldown) // a code was just sent by the previous step

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  const { error } = await useAuthClient().emailOtp.resetPassword({
    email: pendingEmail.value,
    otp: event.data.code.join(''),
    password: event.data.password,
  })
  loading.value = false
  if (error) {
    state.code = []
    form.value?.setErrors([{ name: 'code', message: parseApiError(error).message }])
    return
  }
  pendingEmail.value = ''
  notify.success('Password updated', 'Sign in with your new password.')
  await navigateTo('/auth/sign-in')
}

async function resend() {
  const { error } = await useAuthClient().emailOtp.requestPasswordReset({ email: pendingEmail.value })
  if (error) {
    notify.error('Could not resend the code', error)
    return
  }
  state.code = []
  form.value?.clear()
  startCooldown()
  notify.success('Code sent', 'Check your inbox for a new code.')
}
</script>

<template>
  <AuthStep title="Reset Password" :description="`Enter the 6 digit code we sent to ${pendingEmail} and choose a new password.`">
    <UForm ref="form" :schema="schema" :state="state" :validate-on="['blur', 'change']" class="flex flex-col gap-3.5" @submit="onSubmit">
      <UFormField label="Verification Code" name="code" :error-pattern="/^code(\..*)?$/">
        <AuthCodeInput v-model="state.code" :disabled="loading" />
      </UFormField>

      <UFormField label="New Password" name="password">
        <AuthPasswordInput v-model="state.password" placeholder="Enter new password" autocomplete="new-password" />
      </UFormField>

      <UFormField label="Confirm New Password" name="confirmPassword">
        <AuthPasswordInput v-model="state.confirmPassword" placeholder="Re-enter new password" autocomplete="new-password" />
      </UFormField>

      <UButton type="submit" label="Reset Password" variant="brand" class="mt-2 w-full" :loading="loading" :disabled="!valid" />

      <AuthResend :cooldown="cooldown" @resend="resend" />
    </UForm>
  </AuthStep>
</template>
