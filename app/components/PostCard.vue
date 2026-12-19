<script setup lang="ts">
import type { DropItem } from '~/types/explore'

const props = defineProps<{ drop: DropItem, extras?: boolean, shareUrl?: string }>()
const linkFor = () => props.shareUrl ?? (props.drop.community ? `/communities/${props.drop.community.slug}` : '')
const gate = useAccountGate()
const notify = useNotify()

// Guests are stopped by the gate; reactions and replies are not wired up yet.
function react() {
  gate.run(() => notify.info('Coming soon', 'Reactions and replies are being built.'), 'toast')
}
// Bookmarks are not built yet; sharing copies (or shares) the link to the community.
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
      <button type="button" class="flex items-center gap-1.5 hover:text-highlighted" @click="react">
        <UIcon name="i-lucide-thumbs-up" class="size-4" />
        <span>{{ formatCount(drop.reactionCounts.like) }}</span>
        <span class="sr-only">likes</span>
      </button>
      <button type="button" class="flex items-center gap-1.5 hover:text-highlighted" @click="react">
        <UIcon name="i-lucide-message-circle" class="size-4" />
        <span>{{ formatCount(drop.replyCount) }}</span>
        <span class="sr-only">replies</span>
      </button>
      <NuxtLink v-if="drop.community" :to="`/communities/${drop.community.slug}`" class="hover:text-highlighted">
        Go to community
      </NuxtLink>
      <span v-if="extras || drop.community" class="ml-auto flex items-center gap-3">
        <button type="button" class="hover:text-highlighted" aria-label="Bookmark" @click="notify.info('Coming soon', 'Bookmarks are being built.')"><UIcon name="i-cv-saved" class="size-4" /></button>
        <button type="button" class="hover:text-highlighted" aria-label="Share" @click="share"><UIcon name="i-lucide-share" class="size-4" /></button>
      </span>
    </footer>
  </article>
</template>
