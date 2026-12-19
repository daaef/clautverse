<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { ApiMe } from '~/types/me'

definePageMeta({ backTo: '/auth', backLabel: 'Back' })
useSeoMeta({ title: 'Sign In · Clautverse' })

const schema = z.object({
  email: z.email('Enter a valid email address'),
  password: z.string('Password is required').min(1, 'Password is required'),
  rememberMe: z.boolean().default(true),
})

type Schema = z.output<typeof schema>

const state = reactive<Partial<Schema>>({ email: '', password: '', rememberMe: true })
const valid = computed(() => schema.safeParse(state).success)
const loading = ref(false)
const notify = useNotify()
const pendingEmail = useAuthPendingEmail()

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  const auth = useAuthClient()
  const { email, password, rememberMe } = event.data
  const { error } = await auth.signIn.email({ email, password, rememberMe })

  if (error) {
    loading.value = false
    if (error.code === 'EMAIL_NOT_VERIFIED') {
      // Account exists but was never verified: send a fresh code and continue there.
      await auth.emailOtp.sendVerificationOtp({ email, type: 'email-verification' })
      pendingEmail.value = email
      notify.info('Verify your email', `We sent a 6 digit code to ${email}.`)
      return navigateTo('/auth/verify')
    }
    notify.error('Could not sign you in', error)
    return
  }

  const me = await $fetch<ApiMe>('/api/me')
  loading.value = false
  notify.success('Welcome back', "You're signed in.")
  await navigateTo(me.profileComplete ? '/' : '/auth/complete-profile')
}
</script>

<template>
  <AuthStep title="Welcome Back" description="Good to see you again. Sign in to continue exploring.">
    <UForm :schema="schema" :state="state" :validate-on="['blur', 'change']" class="flex flex-col gap-3.5" @submit="onSubmit">
      <UFormField label="Email Address" name="email">
        <UInput v-model="state.email" type="email" placeholder="you@example.com" autocomplete="email" class="w-full" />
      </UFormField>

      <UFormField label="Password" name="password">
        <AuthPasswordInput v-model="state.password" placeholder="Enter password" autocomplete="current-password" />
      </UFormField>

      <div class="flex items-center justify-between">
        <UCheckbox v-model="state.rememberMe" name="rememberMe" label="Keep me signed in" />
        <ULink to="/auth/forgot-password" class="text-sm font-medium text-brand-purple hover:text-brand-gold">
          Forgot Password
        </ULink>
      </div>

      <UButton type="submit" label="Sign In" variant="brand" class="mt-2 w-full" :loading="loading" :disabled="!valid" />
    </UForm>
  </AuthStep>
</template>
