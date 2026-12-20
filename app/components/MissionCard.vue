<script setup lang="ts">
// One mission: who set it, the XP, how many fans did it (and the target, when there is one), when it ends, and Go.
// Go completes it (or asks for the proof the mission needs). The API decides everything; this only shows the state.
import type { MissionItem } from '~/types/explore'

const props = defineProps<{ mission: MissionItem, communitySlug?: string }>()
const emit = defineEmits<{ done: [] }>()
const gate = useAccountGate()
const notify = useNotify()

const proofOpen = ref(false)
const confirmOpen = ref(false)
const slug = computed(() => props.communitySlug ?? (props.mission as MissionItem & { community?: { slug: string } }).community?.slug)
const link = ref('')
const text = ref('')
const loading = ref(false)

const completion = computed(() => props.mission.viewerCompletion)
const ended = computed(() => props.mission.status !== 'approved')
const progress = computed(() => props.mission.targetCount ? Math.min(100, Math.round((props.mission.completedCount / props.mission.targetCount) * 100)) : null)
const label = computed(() => {
  if (completion.value?.status === 'approved') return 'Done'
  if (completion.value?.status === 'submitted') return 'In review'
  if (completion.value?.status === 'rejected') return 'Not approved'
  return ended.value ? 'Ended' : 'Go'
})
const canGo = computed(() => !completion.value && !ended.value)

// Countdown to the deadline, ticking each second once the page is on screen (so the server and browser agree at first paint).
const now = ref<number | null>(null)
let timer: ReturnType<typeof setInterval> | undefined
onMounted(() => {
  now.value = Date.now()
  timer = setInterval(() => { now.value = Date.now() }, 1000)
})
onBeforeUnmount(() => clearInterval(timer))
const remaining = computed(() => {
  if (!props.mission.deadline || now.value === null || ended.value) return null
  const s = Math.max(0, Math.floor((new Date(props.mission.deadline).getTime() - now.value) / 1000))
  const pad = (n: number) => String(n).padStart(2, '0')
  const days = Math.floor(s / 86400)
  const clock = `${pad(Math.floor((s % 86400) / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`
  return days ? `${days}d ${clock}` : clock
})

// Go takes the fan to the thing the mission asks for. Post and reply missions finish by themselves once the app sees the
// fan do it; only "self" missions are reported by the fan (with proof, or after a plain confirmation).
function go() {
  gate.run(() => {
    const kind = props.mission.kind
    if (kind === 'post' && slug.value) return navigateTo(`/communities/${slug.value}?compose=1`)
    if (kind === 'reply' && slug.value && props.mission.targetDropId) return navigateTo(`/communities/${slug.value}?reply=${props.mission.targetDropId}`)
    if (props.mission.completionPolicy.proof === 'none') confirmOpen.value = true
    else proofOpen.value = true
  })
}
async function submit() {
  loading.value = true
  try {
    const proof = props.mission.completionPolicy.proof
    await $fetch(`/api/missions/${props.mission.id}/completions`, {
      method: 'POST',
      body: proof === 'none' ? {} : { proof: proof === 'link' ? { link: link.value.trim() } : { text: text.value.trim() } },
    })
    proofOpen.value = false
    confirmOpen.value = false
    notify.success(props.mission.completionPolicy.review === 'auto' ? `+${props.mission.xpReward} XP` : 'Sent for review')
    emit('done')
  }
  catch (e) {
    notify.error('Could not complete this mission', e)
  }
  finally {
    loading.value = false
  }
}
</script>

<template>
  <article class="rounded-xl bg-elevated p-4 ring ring-default">
    <div class="flex items-center justify-between gap-3">
      <span class="flex min-w-0 items-center gap-2 rounded-full bg-default/60 py-1 pr-3 pl-1">
        <UAvatar :src="mission.creator?.avatarUrl ?? undefined" :alt="mission.creator?.displayName ?? 'Star'" size="xs" />
        <span class="truncate text-sm font-medium text-highlighted">{{ mission.creator?.displayName ?? mission.creator?.username ?? 'Star' }}</span>
      </span>
      <UBadge :label="`+${mission.xpReward}XP`" color="neutral" variant="subtle" size="sm" />
    </div>

    <h3 class="mt-3 text-lg font-semibold text-highlighted">
      {{ mission.title }}
    </h3>
    <p v-if="mission.description" class="mt-1 text-sm text-muted">
      {{ mission.description }}
    </p>

    <div class="mt-3 flex items-center justify-between text-xs text-muted">
      <span class="flex items-center gap-1"><UIcon name="i-cv-profile" class="size-4" />{{ formatCount(mission.completedCount) }} fans completed</span>
      <span v-if="mission.targetCount">Target: {{ formatCount(mission.targetCount) }}</span>
    </div>
    <div
        v-if="progress !== null"
        class="mt-2 h-1.5 overflow-hidden rounded-full bg-default"
        role="progressbar"
        :aria-valuenow="progress"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-label="Fans who completed this mission"
    >
      <div class="h-full rounded-full bg-linear-to-r from-brand-purple to-brand-gold" :style="{ width: `${progress}%` }" />
    </div>

    <div class="mt-3 flex items-center justify-between">
      <p class="text-xs text-muted">
        <template v-if="remaining">
          Expires in <span class="font-semibold text-highlighted tabular-nums">{{ remaining }}</span>
        </template>
        <template v-else-if="ended">
          This mission has ended
        </template>
      </p>
      <UButton :label="label" variant="brand" size="sm" class="h-9 px-6 text-sm lg:h-9" :disabled="!canGo" :loading="loading && !proofOpen" @click="go" />
    </div>

    <UModal v-model:open="confirmOpen" title="Mark as done?" :ui="{ content: 'max-w-sm rounded-2xl' }">
      <template #body>
        <div class="flex flex-col gap-3">
          <p class="text-sm text-muted">
            Only say yes if you really did it. You get +{{ mission.xpReward }} XP straight away.
          </p>
          <UButton label="Yes, I did it" variant="brand" block :loading="loading" @click="submit" />
          <UButton label="Not yet" color="neutral" variant="outline" block @click="confirmOpen = false" />
        </div>
      </template>
    </UModal>

    <UModal v-model:open="proofOpen" :title="mission.title" :ui="{ content: 'max-w-sm rounded-2xl' }">
      <template #body>
        <form class="flex flex-col gap-3" @submit.prevent="submit">
          <UFormField :label="mission.completionPolicy.proof === 'link' ? 'Link to your proof (https)' : 'Tell us what you did'">
            <UInput v-if="mission.completionPolicy.proof === 'link'" v-model="link" type="url" placeholder="https://" class="w-full" />
            <UTextarea v-else v-model="text" :rows="3" :maxlength="500" class="w-full" />
          </UFormField>
          <UButton type="submit" label="Submit" variant="brand" block :loading="loading" :disabled="!(link.trim() || text.trim())" />
        </form>
      </template>
    </UModal>
  </article>
</template>
