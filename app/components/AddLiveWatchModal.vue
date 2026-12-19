<script setup lang="ts">
// "Add a live watch": the link to something people are watching together (a match, a show), in a community the fan
// joined. We never host the stream. A fan's goes to the Star or a moderator first; staff publish at once.
import type { CommunityCardData, WatchPartyItem } from '~/types/explore'

const props = defineProps<{ communities: CommunityCardData[], communityId?: string | null }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ added: [] }>()
const notify = useNotify()

const chosen = ref<string | undefined>(props.communityId ?? undefined)
const title = ref('')
const link = ref('')
const startNow = ref(true)
const startsAt = ref('')
const loading = ref(false)
watch(open, (value) => {
  if (!value) return
  chosen.value = props.communityId ?? props.communities[0]?.id
  title.value = link.value = startsAt.value = ''
  startNow.value = true
})

const items = computed(() => props.communities.map(c => ({ label: c.name, value: c.id })))
const validLink = computed(() => /^https:\/\/\S+$/.test(link.value.trim()))
const canSend = computed(() => !!chosen.value && title.value.trim().length > 0 && validLink.value && (startNow.value || !!startsAt.value) && !loading.value)

async function submit() {
  if (!canSend.value) return
  loading.value = true
  try {
    const party = await $fetch<WatchPartyItem>(`/api/communities/${chosen.value}/live-watches`, {
      method: 'POST',
      body: {
        title: title.value.trim(),
        link: link.value.trim(),
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
        ...(startNow.value ? {} : { startsAt: new Date(startsAt.value).toISOString() }),
      },
    })
    open.value = false
    if (party.status === 'pending_review') notify.info('Sent for review', 'It will show up once the community approves it.')
    else notify.success(party.status === 'live' ? 'Your live watch is on' : 'Live watch scheduled')
    emit('added')
  }
  catch (e) {
    notify.error('Could not add this live watch', e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <UModal v-model:open="open" title="Add a live watch" description="Share a link to what you are watching, and your community can join in." :ui="{ content: 'max-w-sm rounded-2xl' }">
    <template #body>
      <form class="flex flex-col gap-4" @submit.prevent="submit">
        <UFormField v-if="!communityId" label="Community">
          <USelect v-model="chosen" :items="items" placeholder="Pick a community" class="w-full" />
        </UFormField>
        <UFormField label="What are you watching?">
          <UInput v-model="title" :maxlength="120" placeholder="Match day: the big one" class="w-full" />
        </UFormField>
        <UFormField label="Link to watch (https)" :error="link && !validLink ? 'Use a full https link' : false">
          <UInput v-model="link" type="url" placeholder="https://" class="w-full" />
        </UFormField>
        <UCheckbox v-model="startNow" label="Starting now" />
        <UFormField v-if="!startNow" label="Starts at">
          <UInput v-model="startsAt" type="datetime-local" class="w-full" />
        </UFormField>
        <UButton type="submit" label="Add live watch" variant="brand" block class="h-12 lg:h-12" :loading="loading" :disabled="!canSend" />
      </form>
    </template>
  </UModal>
</template>
