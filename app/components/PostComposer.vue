<script setup lang="ts">
// A member writes a post. The server checks it and the community may require approval, so the answer is
// either "published" or "waiting for review"; the author is never told *why* something is held.
import type { DropItem } from '~/types/explore'

const props = defineProps<{ communityId: string }>()
const emit = defineEmits<{ posted: [post: DropItem] }>()

const MAX = 2000
const text = ref('')
const loading = ref(false)
const notify = useNotify()
const canPost = computed(() => text.value.trim().length > 0 && text.value.length <= MAX && !loading.value)

async function submit() {
  if (!canPost.value) return
  loading.value = true
  try {
    const post = await $fetch<DropItem>(`/api/communities/${props.communityId}/posts`, {
      method: 'POST',
      body: { body: text.value.trim() },
      headers: { 'Idempotency-Key': crypto.randomUUID() },
    })
    text.value = ''
    if (post.status === 'pending_review') notify.info('Post sent for review', 'It will appear once it is approved.')
    else notify.success('Posted')
    emit('posted', post)
  }
  catch (e) {
    notify.error('Could not post', e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <form class="flex flex-col gap-2 rounded-xl bg-elevated p-4 ring ring-default" @submit.prevent="submit">
    <UTextarea v-model="text" :rows="2" autoresize :maxlength="MAX" placeholder="Share something with the community" aria-label="Write a post" />
    <div class="flex items-center justify-between">
      <span class="text-xs text-muted">{{ text.length }}/{{ MAX }}</span>
      <UButton type="submit" label="Post" size="sm" :loading="loading" :disabled="!canPost" />
    </div>
  </form>
</template>
