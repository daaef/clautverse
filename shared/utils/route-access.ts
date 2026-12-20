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

/** Pages that only make sense with an account (joining a community, your missions, notifications, saved posts, settings…): a guest is sent to sign in. */
const ACCOUNT_ONLY = [/^\/communities\/[^/]+\/(join|me|xp)$/, /^\/(missions|notifications|saved|more|apply|feedback)$/, /^\/settings(\/.*)?$/]
const isAccountOnly = (path: string) => ACCOUNT_ONLY.some(re => re.test(path))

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
 * - Signed out: everything except the steps that need a session (profile, onboarding, joining a community, missions, settings…).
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

  if (!me) return path === COMPLETE_PROFILE || path === ONBOARDING || isAccountOnly(path) ? SIGN_IN : null
  if (!me.emailVerified) return path === VERIFY ? null : VERIFY
  if (!me.profileComplete) return path === COMPLETE_PROFILE ? null : COMPLETE_PROFILE
  if (me.onboardingStatus !== 'completed') return path === ONBOARDING ? null : ONBOARDING
  return isUnder(path, '/auth') || path === ONBOARDING ? '/' : null
}

/**
 * May an in-app navigation open on the session we already hold (and confirm it in the background) instead of
 * waiting for the server? Only for a guest we have already confirmed once, or a fully set-up account; never in the
 * middle of verification, profile or onboarding, when leaving or entering those steps (they change the session), or past
 * the session's own expiry. The first load and a hard refresh always wait (the caller passes `inApp: false`).
 */
export function canUseHeldSession(input: {
  inApp: boolean
  from: string
  to: string
  me: (SessionAccess & { sessionExpiresAt?: string | null }) | null
  guestConfirmed: boolean
  now: number
}): boolean {
  const { inApp, from, to, me, guestConfirmed, now } = input
  if (!inApp) return false
  const mid = (p: string) => p.startsWith('/auth') || p === '/onboarding'
  if (mid(from) || mid(to)) return false
  if (me === null) return guestConfirmed
  if (me.sessionExpiresAt && new Date(me.sessionExpiresAt).getTime() <= now) return false
  return isSetUp(me)
}
