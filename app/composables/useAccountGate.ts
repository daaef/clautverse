/**
 * The one place a guest is stopped. Wrap anything an account is needed for:
 *   gate.run(() => doTheThing())            // guest: "Unlock More!" modal
 *   gate.run(() => like(), 'toast')         // guest: light "Join Clautverse" toast (small actions)
 * This is only the friendly half: the API refuses guests on its own.
 */
export function useAccountGate() {
  const session = useSession()
  const unlockOpen = useState('unlock-modal-open', () => false)
  const toast = useToast()

  function run<T>(action: () => T, feedback: 'modal' | 'toast' = 'modal'): T | undefined {
    if (session.value) return action()
    if (feedback === 'toast') {
      toast.add({ title: 'Join Clautverse', description: 'Create an account to continue exploring.', icon: 'i-lucide-sparkles' })
    }
    else {
      unlockOpen.value = true
    }
  }

  return { isGuest: computed(() => !session.value), unlockOpen, run }
}
