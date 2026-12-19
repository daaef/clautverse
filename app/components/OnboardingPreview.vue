<script setup lang="ts">
// The live preview beside onboarding (desktop only): the ghost with the fan's picks gathering around it, so each
// choice shows up straight away. It only displays what the page passes in; nothing here is saved.
defineProps<{
  interest?: { name: string, icon: string } | null
  country?: { code: string, name: string } | null
  show?: { name: string, imageUrl: string | null } | null
  season?: string | null
  faves?: { id: string, name: string, imageUrl: string | null }[]
  /** What the picked Stars unlock: the communities that will show up first. */
  unlocks?: { id: string, name: string, imageUrl: string | null }[]
  /** A short cheer shown for a moment after a pick. */
  cheer?: string | null
  pulse?: number
}>()
const MAX_FACES = 5
</script>

<template>
  <GhostPanel :pulse="pulse">
    <Transition name="cv-bloom">
      <p
          v-if="cheer"
          class="absolute top-[9%] left-1/2 -translate-x-1/2 rounded-full bg-elevated px-4 py-2 text-sm font-semibold whitespace-nowrap text-highlighted ring ring-default"
      >
        {{ cheer }}
      </p>
    </Transition>

    <div class="absolute top-[18%] left-[7%]">
      <Transition name="cv-bloom">
        <span v-if="interest" class="cv-float flex items-center gap-2 rounded-full bg-linear-to-r from-brand-purple to-brand-gold px-4 py-2 text-sm font-medium text-white">
          <UIcon :name="interest.icon" class="size-4" />{{ interest.name }}
        </span>
      </Transition>
    </div>

    <div class="absolute top-[24%] right-[7%]">
      <Transition name="cv-bloom">
        <span v-if="country" class="cv-float flex items-center gap-2 rounded-full bg-elevated px-4 py-2 text-sm font-medium text-highlighted ring ring-default" style="--d: -1.5s">
          <UIcon :name="`i-flag-${country.code.toLowerCase()}-4x3`" class="size-4" />{{ country.name }}
        </span>
      </Transition>
    </div>

    <div class="absolute bottom-[30%] left-[6%]">
      <Transition name="cv-bloom">
        <span v-if="show" class="cv-float flex items-center gap-3 rounded-xl bg-elevated p-2 pr-4 ring ring-default" style="--d: -3s">
          <AppImage :src="show.imageUrl" :alt="show.name" class="size-12 rounded-lg" />
          <span class="max-w-32 truncate text-sm font-semibold text-highlighted">{{ show.name }}</span>
        </span>
      </Transition>
    </div>

    <div class="absolute right-[7%] bottom-[36%]">
      <Transition name="cv-bloom">
        <span v-if="season" class="cv-float flex items-center gap-2 rounded-full bg-elevated px-4 py-2 text-sm font-medium text-highlighted ring ring-default" style="--d: -2s">
          <UIcon name="i-lucide-star" class="size-4 text-brand-purple" />{{ season }}
        </span>
      </Transition>
    </div>

    <div class="absolute bottom-[14%] left-1/2 -translate-x-1/2">
      <Transition name="cv-bloom">
        <div v-if="faves?.length" class="flex items-center">
          <TransitionGroup name="cv-bloom" tag="div" class="flex -space-x-3">
            <AppImage
                v-for="f in faves.slice(0, MAX_FACES)"
                :key="f.id"
                :src="f.imageUrl"
                :alt="f.name"
                class="size-14 rounded-full ring-2 ring-default"
            />
          </TransitionGroup>
          <span v-if="faves.length > MAX_FACES" class="ml-3 text-sm font-semibold text-highlighted">+{{ faves.length - MAX_FACES }}</span>
        </div>
      </Transition>
    </div>

    <!-- The effect of the Fave picks, in one line: the communities they open. -->
    <div class="absolute bottom-[5%] left-1/2 -translate-x-1/2">
      <Transition name="cv-bloom">
        <p v-if="unlocks?.length" class="flex items-center gap-2 rounded-full bg-elevated py-1.5 pr-4 pl-2 text-sm font-medium whitespace-nowrap text-highlighted ring ring-default">
          <span class="flex -space-x-2">
            <UAvatar v-for="c in unlocks.slice(0, 3)" :key="c.id" :src="c.imageUrl ?? undefined" :alt="c.name" size="xs" />
          </span>
          {{ unlocks.length }} {{ unlocks.length === 1 ? 'community' : 'communities' }} ready for you
        </p>
      </Transition>
    </div>
  </GhostPanel>
</template>
