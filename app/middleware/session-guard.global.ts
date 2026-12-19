import type { ApiMe } from '~/types/me'

// Keeps every visitor on the routes that match their session (rules: shared/utils/route-access.ts).
//
// Strict path (the first load, a hard refresh, and anything unusual): ask /api/me and wait for the answer, so a
// page, its layout and the server-rendered HTML always agree. Only a 401 means "signed out": any other failure
// stops the navigation instead of guessing "guest", so a flaky request can never show a signed-in user the landing page.
//
// Fast path (in-app navigation in the browser): when the account is a guest or fully set up, and was confirmed in the
// last minute, the page opens at once on the session we already hold. Older than that, it still opens at once and the
// session is re-confirmed in the background (a changed answer redirects). It is never used while the account is mid-way
// through verification, profile or onboarding, when leaving /auth or /onboarding (those steps change the session), or
// past the session's own expiry. The API checks access on every request regardless, so the fast path only skips waiting.
const FRESH_MS = 60_000

export default defineNuxtRouteMiddleware(async (to, from) => {
  const session = useSession()
  const verifiedAt = useState<number>('session-verified-at', () => 0)
  const nuxtApp = useNuxtApp()

  /** Asks the server who this is. `null` = signed out; throws for anything but a 401. */
  async function fetchMe(): Promise<ApiMe | null> {
    try {
      return await useRequestFetch()<ApiMe>('/api/me')
    }
    catch (e) {
      const { status, statusCode } = e as { status?: number, statusCode?: number }
      if ((status ?? statusCode) === 401) return null
      throw e
    }
  }
  function apply(me: ApiMe | null) {
    session.value = me
    verifiedAt.value = Date.now()
    // The verify step reads the address from app state; a session already knows it.
    const pendingEmail = useAuthPendingEmail()
    if (me && !me.emailVerified && !pendingEmail.value) pendingEmail.value = me.email
  }

  const canTrust = canUseHeldSession({
    inApp: import.meta.client && !nuxtApp.isHydrating && from.matched.length > 0,
    from: from.path,
    to: to.path,
    me: session.value,
    guestConfirmed: verifiedAt.value > 0,
    now: Date.now(),
  })

  if (canTrust) {
    if (Date.now() - verifiedAt.value >= FRESH_MS) {
      // Open now, confirm in the background. A different answer moves the visitor to where they belong.
      verifiedAt.value = Date.now() // one background check at a time
      void fetchMe().then((me) => {
        apply(me)
        const target = authRedirect(useRoute().path, me)
        if (target) return navigateTo(target)
      }).catch(() => { verifiedAt.value = 0 }) // could not confirm: the next navigation asks again, and waits
    }
    const target = authRedirect(to.path, session.value)
    if (target) return navigateTo(target)
    return
  }

  let me: ApiMe | null
  try {
    me = await fetchMe()
  }
  catch {
    return abortNavigation(createError({ statusCode: 503, statusMessage: 'Could not check your session. Please try again.' }))
  }
  apply(me)
  const target = authRedirect(to.path, me)
  if (target) return navigateTo(target)
})
