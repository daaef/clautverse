<script setup lang="ts">
import * as z from 'zod'
import { CalendarDate, getLocalTimeZone, today } from '@internationalized/date'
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

// Latest allowed birth date (exactly 18 today); the calendar opens here and greys out anything later.
const latestBirthDate = today(getLocalTimeZone()).subtract({ years: MINIMUM_AGE })

const schema = z.object({
  username: z.string('Choose a username').trim().toLowerCase()
    .regex(USERNAME_RE, '3-30 characters: letters, numbers or _'),
  dateOfBirth: z.custom<CalendarDate>(v => v instanceof CalendarDate, 'Select your date of birth')
    .refine(d => d.compare(latestBirthDate) <= 0, `You must be ${MINIMUM_AGE} or older to join.`),
})

type Schema = z.output<typeof schema>

const state = shallowReactive<{ username: string, dateOfBirth: CalendarDate | undefined }>({ username: '', dateOfBirth: undefined })
const valid = computed(() => schema.safeParse(state).success)
const loading = ref(false)
const form = useTemplateRef('form')
const inputDate = useTemplateRef('inputDate')
const notify = useNotify()

const { message: availabilityMessage, icon: usernameIcon, color: usernameColor, iconClass: usernameIconClass, highlight: usernameHighlight, blocking: usernameBlocking } = useUsernameAvailability(toRef(state, 'username'))

async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    await $fetch('/api/me', {
      method: 'PATCH',
      // CalendarDate.toString() is always ISO YYYY-MM-DD, whatever the display locale: what PATCH /api/me expects.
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
        <UInputDate
            ref="inputDate"
            v-model="state.dateOfBirth"
            :max-value="latestBirthDate"
            :default-placeholder="latestBirthDate"
            class="w-full"
        >
          <template #trailing>
            <UPopover :reference="inputDate?.inputsRef[0]?.$el">
              <UButton color="neutral" variant="link" size="sm" icon="i-lucide-calendar" aria-label="Open calendar" class="px-0" />
              <template #content>
                <UCalendar
                    v-model="state.dateOfBirth"
                            :max-value="latestBirthDate"
                    :default-placeholder="latestBirthDate"
                    view-control
                    class="p-2"
                />
              </template>
            </UPopover>
          </template>
        </UInputDate>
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
