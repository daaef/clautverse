<script setup lang="ts">
import type { DropItem } from '~/types/explore'

defineProps<{ drop: DropItem }>()
const gate = useAccountGate()
const notify = useNotify()

// Guests are stopped by the gate; reactions and replies are not wired up yet.
function react() {
  gate.run(() => notify.info('Coming soon', 'Reactions and replies are being built.'), 'toast')
}
// Image posts have no uploaded media yet (the API's `media` is always null): they carry the picture's URL in the body.
const isImage = (d: DropItem) => d.type === 'image' && !!d.body && /^https?:\/\//.test(d.body)
</script>

<template>
  <article class="rounded-xl bg-elevated p-4 ring ring-default">
    <header class="flex items-center gap-3">
      <UAvatar :src="drop.talent?.imageUrl ?? undefined" :alt="drop.talent?.name" size="md" />
      <div class="min-w-0 flex-1">
        <p class="truncate text-sm font-semibold text-highlighted">
          {{ drop.talent?.name ?? 'Clautverse' }}
        </p>
        <p class="text-xs text-muted">
          {{ timeAgo(drop.publishedAt) }}
        </p>
      </div>
    </header>

    <div v-if="drop.locked" class="mt-3 flex items-center gap-2 rounded-lg bg-default/60 p-3 text-sm text-muted">
      <UIcon name="i-lucide-lock" class="size-4 shrink-0" />
      <span>{{ drop.teaser ?? 'Members only' }}</span>
    </div>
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
    </footer>
  </article>
</template>
