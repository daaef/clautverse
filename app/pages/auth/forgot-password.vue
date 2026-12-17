<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ backTo: '/auth/sign-in', backLabel: 'Back' })
useSeoMeta({ title: 'Forgot Password · Clautverse' })

const schema = z.object({ email: z.email('Enter a valid email address') })
type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ email: '' })
const valid = computed(() => schema.safeParse(state).success)
const loading = ref(false)
const notify = useNotify()
const pendingEmail = useAuthPendingEmail()

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  const { email } = event.data
  // The API answers the same whether or not the email has an account (no account enumeration).
  const { error } = await useAuthClient().emailOtp.requestPasswordReset({ email })
  loading.value = false
  if (error) {
    notify.error('Could not send the code', error)
    return
  }
  notify.success('Code sent', `If ${email} has an account, we sent a 6 digit code.`)
  pendingEmail.value = email
  await navigateTo('/auth/reset-password')
}
</script>

<template>
  <AuthStep title="Forgot Password" description="Enter your email and we'll send you a 6 digit code to reset your password.">
    <UForm :schema="schema" :state="state" :validate-on="['blur', 'change']" class="flex flex-col gap-3.5" @submit="onSubmit">
      <UFormField label="Email Address" name="email">
        <UInput v-model="state.email" type="email" placeholder="you@example.com" autocomplete="email" class="w-full" />
      </UFormField>

      <UButton type="submit" label="Send Code" variant="brand" class="mt-2 w-full" :loading="loading" :disabled="!valid" />
    </UForm>
  </AuthStep>
</template>
