import type { ApiMe } from '~/types/me'

// Keeps every visitor on the routes that match their session (rules: shared/utils/route-access.ts).
// Asks /api/me on every navigation (cookies are forwarded during SSR), so the answer is never stale
// after sign-in, verification, profile completion, onboarding or a sign-out from the API Explorer.
// Only a 401 means "signed out": any other failure stops the navigation instead of guessing "guest",
// so a flaky request can never show a signed-in user the landing page.
export default defineNuxtRouteMiddleware(async (to) => {
  const session = useSession()
  let me: ApiMe | null
  try {
    me = await useRequestFetch()<ApiMe>('/api/me')
  }
  catch (e) {
    const { status, statusCode } = e as { status?: number, statusCode?: number }
    if ((status ?? statusCode) !== 401) {
      return abortNavigation(createError({ statusCode: 503, statusMessage: 'Could not check your session. Please try again.' }))
    }
    me = null
  }
  session.value = me

  // The verify step reads the address from app state; a session already knows it.
  const pendingEmail = useAuthPendingEmail()
  if (me && !me.emailVerified && !pendingEmail.value) pendingEmail.value = me.email

  const target = authRedirect(to.path, me)
  if (target) return navigateTo(target)
})
