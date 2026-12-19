/** What the route guard needs to know about the current session. `null` means signed out. */
export interface SessionAccess {
  emailVerified: boolean
  profileComplete: boolean
  onboardingStatus: 'not_started' | 'in_progress' | 'completed'
}

const VERIFY = '/auth/verify'
const COMPLETE_PROFILE = '/auth/complete-profile'
const SIGN_IN = '/auth/sign-in'
const ONBOARDING = '/onboarding'

/** The lane step of joining a community. It needs an account, so a guest is sent to sign in instead. */
const isJoinStep = (path: string) => /^\/communities\/[^/]+\/join$/.test(path)

const isUnder = (path: string, base: string) => path === base || path.startsWith(`${base}/`)

/** Verified email, finished profile and finished onboarding: the account is ready for the app. */
export function isSetUp(me: SessionAccess | null | undefined): me is SessionAccess {
  return !!me && me.emailVerified && me.profileComplete && me.onboardingStatus === 'completed'
}

/**
 * What `/` shows. The one rule for the shared address: the app for a ready account, the landing page
 * for everyone else (the guard sends a half-set-up account to its next step before `/` renders).
 */
export function homeView(me: SessionAccess | null | undefined): 'feed' | 'landing' {
  return isSetUp(me) ? 'feed' : 'landing'
}

/**
 * Where a visitor must be sent instead of `path`, or `null` when they may stay.
 *
 * - Signed out: everything except the steps that need a session (profile, onboarding, joining a community).
 * - Signed in, email not verified: only the verify step.
 * - Signed in, profile incomplete: only the complete-profile step.
 * - Signed in, onboarding not finished: only the onboarding step.
 * - Signed in and ready: nothing under /auth, and not the onboarding step again.
 *
 * `/docs` is always open: the API Explorer is where its sign-out button lives.
 */
export function authRedirect(rawPath: string, me: SessionAccess | null): string | null {
  const path = rawPath.length > 1 ? rawPath.replace(/\/+$/, '') : rawPath
  if (isUnder(path, '/docs')) return null

  if (!me) return path === COMPLETE_PROFILE || path === ONBOARDING || isJoinStep(path) ? SIGN_IN : null
  if (!me.emailVerified) return path === VERIFY ? null : VERIFY
  if (!me.profileComplete) return path === COMPLETE_PROFILE ? null : COMPLETE_PROFILE
  if (me.onboardingStatus !== 'completed') return path === ONBOARDING ? null : ONBOARDING
  return isUnder(path, '/auth') || path === ONBOARDING ? '/' : null
}
