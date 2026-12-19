<script setup lang="ts">
import type { CommunityCardData } from '~/types/explore'

const props = defineProps<{ community: CommunityCardData }>()
const { join, isMember } = useJoinCommunity()
const joined = computed(() => isMember(props.community))
</script>

<template>
  <UButton v-if="joined" label="Joined" color="neutral" variant="soft" size="sm" disabled />
  <UButton v-else label="Join" color="neutral" variant="outline" size="sm" @click="join(community)" />
</template>
