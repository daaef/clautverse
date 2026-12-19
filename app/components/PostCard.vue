<script setup lang="ts">
import type { DropItem } from '~/types/explore'

const props = defineProps<{ drop: DropItem, extras?: boolean, shareUrl?: string }>()
const linkFor = () => props.shareUrl ?? (props.drop.community ? `/communities/${props.drop.community.slug}` : '')
const gate = useAccountGate()
const notify = useNotify()

// Likes and bookmarks answer at once (the number and the icon change first) and are put back if the server says no.
// Guests are stopped by the gate; the API checks membership and access itself.
const liked = ref(props.drop.viewerReaction === 'like')
const likes = ref(props.drop.reactionCounts.like)
const saved = ref(props.drop.viewerBookmarked ?? false)
const replies = ref(props.drop.replyCount)
const repliesOpen = ref(false)
const busy = ref(false)

function toggleLike() {
  gate.run(async () => {
    if (busy.value) return
    busy.value = true
    const before = { liked: liked.value, likes: likes.value }
    liked.value = !before.liked
    likes.value = Math.max(0, before.likes + (liked.value ? 1 : -1))
    try {
      const res = await $fetch<{ reactionCounts: { like: number } }>(`/api/drops/${props.drop.id}/reactions/me`, { method: liked.value ? 'PUT' : 'DELETE' })
      likes.value = res.reactionCounts.like
    }
    catch (e) {
      liked.value = before.liked
      likes.value = before.likes
      notify.error('Could not like this post', e)
    }
    finally {
      busy.value = false
    }
  }, 'toast')
}
function openReplies() {
  gate.run(() => { repliesOpen.value = true }, 'toast')
}
function toggleBookmark() {
  gate.run(async () => {
    const before = saved.value
    saved.value = !before
    try {
      await $fetch(`/api/drops/${props.drop.id}/bookmark`, { method: before ? 'DELETE' : 'PUT' })
      if (!before) notify.success('Saved', 'Find it under Saved in the More menu.')
    }
    catch (e) {
      saved.value = before
      notify.error('Could not save this post', e)
    }
  }, 'toast')
}
// Sharing copies (or shares) the link to the community.
async function share() {
  const url = `${window.location.origin}${linkFor()}`
  try {
    if (typeof navigator.share === 'function') await navigator.share({ url })
    else { await navigator.clipboard.writeText(url); notify.success('Link copied') }
  }
  catch {
    // Closed the share sheet or copying was blocked: nothing to report.
  }
}
const authorName = (d: DropItem) => (d.byStar ? d.talent?.name : d.author?.displayName ?? d.author?.username) ?? 'Clautverse fan'
const authorImage = (d: DropItem) => (d.byStar ? d.talent?.imageUrl : d.author?.avatarUrl) ?? undefined
// Image posts have no uploaded media yet (the API's `media` is always null): they carry the picture's URL in the body.
const isImage = (d: DropItem) => d.type === 'image' && !!d.body && /^https?:\/\//.test(d.body)
</script>

<template>
  <article class="rounded-xl bg-elevated p-4 ring ring-default">
    <header class="flex items-center gap-3">
      <UAvatar :src="authorImage(drop)" :alt="authorName(drop)" size="md" />
      <div class="min-w-0 flex-1">
        <p class="flex items-center gap-1 text-sm font-semibold text-highlighted">
          <span class="truncate">{{ authorName(drop) }}</span>
          <UIcon v-if="drop.byStar" name="i-lucide-badge-check" class="size-4 shrink-0 text-brand-purple" />
          <span v-if="drop.byStar" class="sr-only">Star</span>
        </p>
        <p class="text-xs text-muted">
          {{ drop.status === 'pending_review' ? 'Waiting for review' : timeAgo(drop.publishedAt) }}
        </p>
      </div>
    </header>

    <div v-if="drop.locked" class="mt-3 flex items-center gap-2 rounded-lg bg-default/60 p-3 text-sm text-muted">
      <UIcon name="i-lucide-lock" class="size-4 shrink-0" />
      <span>{{ drop.teaser ?? 'Members only' }}</span>
    </div>
    <p v-else-if="drop.type === 'voice'" class="mt-3 flex items-center gap-2 rounded-lg bg-default/60 p-3 text-sm text-muted">
      <UIcon name="i-lucide-mic" class="size-4 shrink-0" />
      <span>{{ drop.teaser ?? 'Voice note' }}</span>
    </p>
    <AppImage v-else-if="isImage(drop)" :src="drop.body" :alt="drop.teaser ?? ''" class="mt-3 aspect-4/3 w-full rounded-lg" />
    <p v-else class="mt-3 whitespace-pre-line text-sm text-default">
      {{ drop.body }}
    </p>

    <footer class="mt-3 flex items-center gap-4 text-sm text-muted">
      <button type="button" class="flex items-center gap-1.5 hover:text-highlighted" :class="liked ? 'text-brand-purple' : ''" :aria-pressed="liked" @click="toggleLike">
        <UIcon name="i-lucide-thumbs-up" class="size-4" />
        <span>{{ formatCount(likes) }}</span>
        <span class="sr-only">likes</span>
      </button>
      <button type="button" class="flex items-center gap-1.5 hover:text-highlighted" @click="openReplies">
        <UIcon name="i-lucide-message-circle" class="size-4" />
        <span>{{ formatCount(replies) }}</span>
        <span class="sr-only">replies</span>
      </button>
      <NuxtLink v-if="drop.community" :to="`/communities/${drop.community.slug}`" class="hover:text-highlighted">
        Go to community
      </NuxtLink>
      <span v-if="extras || drop.community" class="ml-auto flex items-center gap-3">
        <button type="button" class="hover:text-highlighted" :class="saved ? 'text-brand-purple' : ''" :aria-pressed="saved" aria-label="Bookmark" @click="toggleBookmark"><UIcon name="i-cv-saved" class="size-4" /></button>
        <button type="button" class="hover:text-highlighted" aria-label="Share" @click="share"><UIcon name="i-lucide-share" class="size-4" /></button>
      </span>
    </footer>
  <RepliesModal v-model:open="repliesOpen" :drop-id="drop.id" @posted="replies++" />
  </article>
</template>
