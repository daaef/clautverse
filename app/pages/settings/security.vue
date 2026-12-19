<script setup lang="ts">
// Login and Security: change the password (and sign out of every other device while at it).
definePageMeta({ layout: 'app', rail: false })
useSeoMeta({ title: 'Login and Security · Clautverse' })

const notify = useNotify()
const current = ref('')
const next = ref('')
const confirm = ref('')
const saving = ref(false)
const mismatch = computed(() => !!confirm.value && confirm.value !== next.value)
const canSave = computed(() => !!current.value && next.value.length >= PASSWORD_MIN && next.value === confirm.value && !saving.value)

async function save() {
  saving.value = true
  const { error } = await useAuthClient().changePassword({ currentPassword: current.value, newPassword: next.value, revokeOtherSessions: true })
  saving.value = false
  if (error) {
    notify.error('Could not change the password', { message: error.message ?? 'Check your current password and try again.' })
    return
  }
  current.value = next.value = confirm.value = ''
  notify.success('Password changed', 'Other devices were signed out.')
}
</script>

<template>
  <div>
    <PageHeader title="Login and Security" />
    <form class="flex flex-col gap-4" @submit.prevent="save">
      <UFormField label="Current password">
        <AuthPasswordInput v-model="current" placeholder="Current password" autocomplete="current-password" />
      </UFormField>
      <UFormField label="New password" :help="`At least ${PASSWORD_MIN} characters.`">
        <AuthPasswordInput v-model="next" placeholder="New password" autocomplete="new-password" />
      </UFormField>
      <UFormField label="Confirm new password" :error="mismatch ? 'The passwords do not match' : false">
        <AuthPasswordInput v-model="confirm" placeholder="Re-enter new password" autocomplete="new-password" />
      </UFormField>
      <UButton type="submit" label="Change password" variant="brand" block class="h-12 lg:h-12" :loading="saving" :disabled="!canSave" />
    </form>
  </div>
</template>
