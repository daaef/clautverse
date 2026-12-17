<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ backTo: '/auth', backLabel: 'Back' })
useSeoMeta({ title: 'Create an Account · Clautverse' })

const schema = z.object({
  email: z.email('Enter a valid email address'),
  ...passwordPairShape,
}).refine(passwordsMatch, passwordsMismatch)

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ email: '', password: '', confirmPassword: '' })
const valid = computed(() => schema.safeParse(state).success)
const loading = ref(false)
const form = useTemplateRef('form')
const notify = useNotify()
const pendingEmail = useAuthPendingEmail()

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  const { email, password } = event.data
  const { error } = await useAuthClient().signUp.email({ email, password, name: email.split('@')[0]! })
  loading.value = false
  if (error) {
    if (error.status === 422 || error.code === 'USER_ALREADY_EXISTS')
      form.value?.setErrors([{ name: 'email', message: parseApiError(error).message }])
    else
      notify.error('Could not create your account', error)
    return
  }
  notify.success('Account created', `We sent a 6 digit code to ${email}.`)
  pendingEmail.value = email
  await navigateTo('/auth/verify')
}
</script>

<template>
  <AuthStep title="Create an Account" description="Let's get you started to a new Clautverse account">
    <UForm ref="form" :schema="schema" :state="state" :validate-on="['blur', 'change']" class="flex flex-col gap-3.5" @submit="onSubmit">
      <UFormField label="Email Address" name="email">
        <UInput v-model="state.email" type="email" placeholder="you@example.com" autocomplete="email" class="w-full" />
      </UFormField>

      <UFormField label="Password" name="password">
        <AuthPasswordInput v-model="state.password" placeholder="Enter password" autocomplete="new-password" />
      </UFormField>

      <UFormField label="Confirm Password" name="confirmPassword">
        <AuthPasswordInput v-model="state.confirmPassword" placeholder="Re-enter password" autocomplete="new-password" />
      </UFormField>

      <UButton type="submit" label="Next" variant="brand" class="mt-2 w-full" :loading="loading" :disabled="!valid" />

      <p class="text-center text-sm text-muted">
        Already have an account?
        <ULink to="/auth/sign-in" class="text-highlighted hover:text-brand-gold">Sign in</ULink>
      </p>
    </UForm>
  </AuthStep>
</template>
