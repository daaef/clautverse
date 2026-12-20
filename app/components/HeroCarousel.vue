<script setup lang="ts">
// Plain CSS scroll-snap instead of UCarousel: no extra dependency (Embla) and no JS animation on older phones.
import type { Banner } from '~/types/explore'

defineProps<{ banners: Banner[] }>()
const gate = useAccountGate()
const track = useTemplateRef<HTMLElement>('track')
const active = ref(0)
useDragScroll(track, { snap: 'page' })

function onScroll() {
  const el = track.value
  if (el) active.value = Math.round(el.scrollLeft / el.clientWidth)
}
function go(i: number) {
  track.value?.scrollTo({ left: i * track.value.clientWidth, behavior: 'smooth' })
}
// Guests can look at the banners but not follow them.
function open(b: Banner) {
  gate.run(() => (b.communitySlug ? navigateTo(`/communities/${b.communitySlug}`) : undefined))
}
</script>

<template>
  <section v-if="banners.length" aria-label="Featured" class="relative">
    <ul
        ref="track"
        class="flex snap-x snap-mandatory overflow-x-auto rounded-xl [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        @scroll.passive="onScroll"
    >
      <li v-for="b in banners" :key="b.id" class="relative aspect-16/10 w-full shrink-0 snap-center">
        <button type="button" class="absolute inset-0 text-left" @click="open(b)">
          <AppImage :src="b.imageUrl" :alt="b.title" class="size-full" />
          <span class="absolute inset-0 bg-linear-to-t from-default/90 via-transparent to-transparent" aria-hidden="true" />
          <span class="absolute inset-x-0 bottom-0 p-4 pb-9">
            <span class="block text-xl font-bold text-highlighted">{{ b.title }}</span>
            <span v-if="b.subtitle" class="mt-0.5 block text-sm text-muted">{{ b.subtitle }}</span>
          </span>
        </button>
      </li>
    </ul>
    <div v-if="banners.length > 1" class="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
      <button
          v-for="(b, i) in banners"
          :key="b.id"
          type="button"
          :aria-label="`Show banner ${i + 1}`"
          :aria-current="i === active ? 'true' : undefined"
          class="h-1.5 rounded-full transition-all"
          :class="i === active ? 'w-5 bg-highlighted' : 'w-1.5 bg-muted'"
          @click="go(i)"
      />
    </div>
  </section>
</template>
