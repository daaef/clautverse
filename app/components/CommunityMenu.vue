<script setup lang="ts">
// The "More" pop-up on a community the fan has joined: share, alert settings, leave (with a confirm step, because
// leaving gives up the lane and any Originals number for good). Rows for screens that are not built yet say so.
import type { CommunityDetail } from '~/types/explore'

const props = defineProps<{ community: CommunityDetail }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ changed: [], left: [] }>()
const notify = useNotify()

const membership = computed(() => props.community.viewerMembership)
const confirmLeave = ref(false)
const busy = ref(false)
watch(open, (value) => { if (!value) confirmLeave.value = false })

const soon = (what: string) => { notify.info('Coming soon', `${what} is being built.`) }

async function share() {
  const url = `${window.location.origin}/communities/${props.community.slug}`
  try {
    // The native share sheet where the device has one; otherwise copy the link.
    if (typeof navigator.share === 'function') await navigator.share({ title: props.community.name, url })
    else { await navigator.clipboard.writeText(url); notify.success('Link copied') }
  }
  catch {
    // The person closed the share sheet, or copying was blocked: nothing to report.
  }
}

const alerts = computed({
  get: () => membership.value?.alertsEnabled ?? false,
  set: (value: boolean) => { void setAlerts(value) },
})
async function setAlerts(value: boolean) {
  if (!membership.value) return
  try {
    await $fetch(`/api/memberships/${membership.value.id}`, { method: 'PATCH', body: { alertsEnabled: value } })
    emit('changed')
  }
  catch (e) {
    notify.error('Could not change alerts', e)
  }
}

async function leave() {
  busy.value = true
  try {
    await $fetch(`/api/communities/${props.community.id}/leave`, { method: 'POST' })
    open.value = false
    notify.success(`You left ${props.community.name}`)
    emit('left')
  }
  catch (e) {
    notify.error('Could not leave', e)
  }
  finally {
    busy.value = false
  }
}

const rowClass = 'flex w-full items-center gap-3 px-1 py-3 text-left text-sm text-default hover:text-highlighted'
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #content>
      <div class="p-5">
        <template v-if="!confirmLeave">
          <div class="mb-2 flex items-center justify-between">
            <h2 class="text-lg font-semibold text-highlighted">
              More
            </h2>
            <UButton icon="i-lucide-x" color="neutral" variant="ghost" size="sm" aria-label="Close" @click="open = false" />
          </div>
          <ul class="divide-y divide-default">
            <li><button type="button" :class="rowClass" @click="soon('Your community profile')"><UIcon name="i-cv-profile" class="size-5" />View my community profile<UIcon name="i-lucide-chevron-right" class="ml-auto size-4 text-muted" /></button></li>
            <li><button type="button" :class="rowClass" @click="soon('Searching inside a community')"><UIcon name="i-cv-discover" class="size-5" />Search<UIcon name="i-lucide-chevron-right" class="ml-auto size-4 text-muted" /></button></li>
            <li><button type="button" :class="rowClass" @click="soon('Bookmarks')"><UIcon name="i-cv-saved" class="size-5" />Bookmark<UIcon name="i-lucide-chevron-right" class="ml-auto size-4 text-muted" /></button></li>
            <li><button type="button" :class="rowClass" @click="share"><UIcon name="i-lucide-share" class="size-5" />Share<UIcon name="i-lucide-chevron-right" class="ml-auto size-4 text-muted" /></button></li>
            <li :class="`${rowClass} cursor-default hover:text-default`">
              <UIcon name="i-cv-notification" class="size-5" />
              <span id="alerts-label">Alert settings</span>
              <USwitch v-model="alerts" class="ml-auto" aria-labelledby="alerts-label" />
            </li>
            <li><button type="button" :class="`${rowClass} text-muted`" @click="confirmLeave = true"><UIcon name="i-lucide-circle-minus" class="size-5" />Leave community</button></li>
          </ul>
        </template>
        <div v-else class="flex flex-col gap-3">
          <h2 class="text-lg font-semibold text-highlighted">
            Leave {{ community.name }}?
          </h2>
          <p class="text-sm text-muted">
            You'll lose your lane{{ membership?.originalPosition ? ' and your Original number, which can\'t be given back' : '' }}. You can join again later.
          </p>
          <UButton label="Leave community" color="error" block :loading="busy" @click="leave" />
          <UButton label="Stay" color="neutral" variant="outline" block @click="confirmLeave = false" />
        </div>
      </div>
    </template>
  </UModal>
</template>
