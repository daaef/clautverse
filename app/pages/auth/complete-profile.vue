<script setup lang="ts">
import * as z from 'zod'
import { CalendarDate } from '@internationalized/date'
import type { FormSubmitEvent } from '@nuxt/ui'
import type { ApiMe } from '~/types/me'

definePageMeta({
  backTo: '/auth/sign-in',
  backLabel: 'Back',
  // Needs a signed-in session; finished profiles skip this step.
  middleware: async () => {
    const me = await useRequestFetch()<ApiMe>('/api/me').catch(() => null)
    if (!me) return navigateTo('/auth/sign-in')
    if (me.profileComplete) return navigateTo('/')
  },
})
useSeoMeta({ title: 'Complete Profile · Clautverse' })

const schema = z.object({
  username: z.string('Choose a username').trim().toLowerCase()
    .regex(USERNAME_RE, '3-30 characters: letters, numbers or _'),
  dateOfBirth: z.custom<CalendarDate>(v => v instanceof CalendarDate, 'Select your date of birth'),
})

type Schema = z.output<typeof schema>

const state = shallowReactive<{ username: string, dateOfBirth: CalendarDate | undefined }>({ username: '', dateOfBirth: undefined })
const valid = computed(() => schema.safeParse(state).success)
const loading = ref(false)
const form = useTemplateRef('form')
const notify = useNotify()

const { message: availabilityMessage, icon: usernameIcon, color: usernameColor, iconClass: usernameIconClass, highlight: usernameHighlight, blocking: usernameBlocking } = useUsernameAvailability(toRef(state, 'username'))

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    await $fetch('/api/me', {
      method: 'PATCH',
      body: { username: event.data.username, dateOfBirth: event.data.dateOfBirth.toString() },
    })
    notify.success('Profile complete', 'Welcome to Clautverse!')
    await navigateTo('/')
  }
  catch (e) {
    const { code, message, fields } = parseApiError(e)
    if (code === 'CONFLICT')
      form.value?.setErrors([{ name: 'username', message }])
    else if (fields?.dateOfBirth)
      form.value?.setErrors([{ name: 'dateOfBirth', message }])
    else
      notify.error('Could not save your profile', e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <AuthStep title="Complete Profile" description="Fill in the information below to complete your profile.">
    <UForm ref="form" :schema="schema" :state="state" :validate-on="['blur', 'change']" class="flex flex-col gap-3.5" @submit="onSubmit">
      <UFormField label="Username" name="username" :error="availabilityMessage || undefined">
        <UInput
            v-model="state.username"
            placeholder="Enter username"
            autocomplete="username"
            class="w-full"
            :color="usernameColor"
            :highlight="usernameHighlight"
            :trailing-icon="usernameIcon"
            :ui="{ trailingIcon: usernameIconClass }"
        />
      </UFormField>

      <UFormField label="Date of Birth" name="dateOfBirth" help="You must be 18 or older to join.">
        <UInputDate v-model="state.dateOfBirth" class="w-full" />
      </UFormField>

      <UButton
          type="submit"
          label="Complete"
          variant="brand"
          class="mt-2 w-full"
          :loading="loading"
          :disabled="!valid || usernameBlocking"
      />
    </UForm>
  </AuthStep>
</template>
