export type UsernameStatus = 'idle' | 'checking' | 'available' | 'unavailable'

/**
 * Debounced live check of a username against GET /api/auth/username-check, plus the
 * field styling for each state (ring colour, trailing icon). Reusable for any username field.
 */
export function useUsernameAvailability(username: Ref<string>, delay = 400) {
  const status = ref<UsernameStatus>('idle')
  const message = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(username, (value) => {
    clearTimeout(timer)
    message.value = ''
    const candidate = value.trim().toLowerCase()
    if (!USERNAME_RE.test(candidate)) {
      status.value = 'idle'
      return
    }
    status.value = 'checking'
    timer = setTimeout(async () => {
      const res = await $fetch<{ available: boolean, reason?: string }>('/api/auth/username-check', { query: { username: candidate } }).catch(() => null)
      if (candidate !== username.value.trim().toLowerCase()) return // stale response
      if (!res) {
        status.value = 'idle'
        return
      }
      status.value = res.available ? 'available' : 'unavailable'
      message.value = res.available ? '' : res.reason === 'reserved' ? 'That username is reserved.' : 'That username is taken.'
    }, delay)
  })
  onBeforeUnmount(() => clearTimeout(timer))

  // Validation feedback lives in the field itself: a coloured ring (UInput `color` + `highlight`)
  // and a trailing status icon.
  const icon = computed(() => ({
    checking: 'i-lucide-loader-circle',
    available: 'i-heroicons-check-circle-solid',
    unavailable: 'i-heroicons-x-circle-solid',
    idle: undefined,
  })[status.value])
  const color = computed(() => status.value === 'available' ? 'info' as const : status.value === 'unavailable' ? 'error' as const : 'primary' as const)
  const iconClass = computed(() => ({ checking: 'animate-spin', available: 'text-info', unavailable: 'text-error', idle: '' })[status.value])
  const highlight = computed(() => status.value === 'available' || status.value === 'unavailable')
  /** True while the form must not be submitted. */
  const blocking = computed(() => status.value === 'checking' || status.value === 'unavailable')

  return { status, message, icon, color, iconClass, highlight, blocking }
}
