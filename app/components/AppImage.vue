<script setup lang="ts">
// Picture with a pulsing placeholder while it loads and a brand-gradient fallback when it is missing or broken.
// Size and shape come from the caller's classes. Plain <img>: the pictures are small remote placeholders for now.
const props = defineProps<{ src?: string | null, alt?: string }>()
const loaded = ref(false)
const failed = ref(false)
const img = useTemplateRef<HTMLImageElement>('img')

watch(() => props.src, () => {
  loaded.value = false
  failed.value = false
})
// An image that finished loading before hydration never fires `load` in the browser: check it once mounted.
onMounted(() => {
  if (img.value?.complete && img.value.naturalWidth) loaded.value = true
})
</script>

<template>
  <div class="overflow-hidden bg-elevated" :class="{ 'animate-pulse': !!src && !loaded && !failed }">
    <img
        v-if="src && !failed"
        ref="img"
        :src="src"
        :alt="alt ?? ''"
        loading="lazy"
        decoding="async"
        class="size-full object-cover"
        @load="loaded = true"
        @error="failed = true"
    >
    <div v-else class="size-full bg-linear-to-br from-brand-purple/40 to-brand-gold/40" aria-hidden="true" />
  </div>
</template>
