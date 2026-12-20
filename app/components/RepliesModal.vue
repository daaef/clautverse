<script setup lang="ts">
// The conversation under a post: replies in order, and a box to add yours. Members only can reply (the API checks).
import type { Page } from '~/types/explore'

interface Reply { id: string, body: string | null, status: string, createdAt: string, author: { displayName: string | null, username: string | null, avatarUrl: string | null } | null }

const props = defineProps<{ dropId: string }>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ posted: [] }>()
const notify = useNotify()

const replies = ref<Reply[]>([])
const loading = ref(false)
const text = ref('')
const sending = ref(false)

async function load() {
  loading.value = true
  try {
    replies.value = (await $fetch<Page<Reply>>(`/api/drops/${props.dropId}/replies`, { query: { limit: 50 } })).items
  }
  catch (e) {
    notify.error('Could not load the replies', e)
  }
  finally {
    loading.value = false
  }
}
watch(open, (value) => { if (value) void load() })

async function send() {
  if (!text.value.trim()) return
  sending.value = true
  try {
    await $fetch(`/api/drops/${props.dropId}/replies`, { method: 'POST', body: { body: text.value.trim() }, headers: { 'Idempotency-Key': crypto.randomUUID() } })
    text.value = ''
    emit('posted')
    await load()
  }
  catch (e) {
    notify.error('Could not send your reply', e)
  }
  finally {
    sending.value = false
  }
}
const nameOf = (r: Reply) => r.author?.displayName ?? (r.author?.username ? `@${r.author.username}` : 'Clautverse fan')
</script>

<template>
  <UModal v-model:open="open" title="Replies" :ui="{ content: 'max-w-md rounded-2xl' }">
    <template #body>
      <div class="flex flex-col gap-4">
        <div v-if="loading && !replies.length" class="flex flex-col gap-2" aria-busy="true">
          <USkeleton v-for="n in 3" :key="n" class="h-12 w-full" />
        </div>
        <p v-else-if="!replies.length" class="text-sm text-muted">
          No replies yet. Start the conversation.
        </p>
        <ul v-else class="flex max-h-80 flex-col gap-3 overflow-y-auto">
          <li v-for="r in replies" :key="r.id" class="flex items-start gap-2">
            <UAvatar :src="r.author?.avatarUrl ?? undefined" :alt="nameOf(r)" size="sm" />
            <div class="min-w-0">
              <p class="text-xs text-muted">
                <span class="font-semibold text-highlighted">{{ nameOf(r) }}</span> · {{ timeAgo(r.createdAt) }}
              </p>
              <p class="text-sm whitespace-pre-line text-default">
                {{ r.body ?? 'This reply was removed.' }}
              </p>
            </div>
          </li>
        </ul>
        <form class="flex items-end gap-2" @submit.prevent="send">
          <UTextarea v-model="text" :rows="1" autoresize :maxlength="1000" placeholder="Write a reply" aria-label="Your reply" class="flex-1" />
          <UButton type="submit" label="Send" variant="brand" size="sm" class="h-10 px-5 text-sm lg:h-10" :loading="sending" :disabled="!text.trim()" />
        </form>
      </div>
    </template>
  </UModal>
</template>
