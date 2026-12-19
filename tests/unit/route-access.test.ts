import { describe, expect, it } from 'vitest'
import { authRedirect, canUseHeldSession, homeView, isSetUp } from '../../shared/utils/route-access'

const unverified = { emailVerified: false, profileComplete: false, onboardingStatus: 'not_started' as const }
const noProfile = { emailVerified: true, profileComplete: false, onboardingStatus: 'not_started' as const }
const noOnboarding = { emailVerified: true, profileComplete: true, onboardingStatus: 'in_progress' as const }
const ready = { emailVerified: true, profileComplete: true, onboardingStatus: 'completed' as const }

describe('authRedirect', () => {
  it('lets signed-out visitors use the public and auth routes', () => {
    for (const p of ['/', '/auth', '/auth/sign-in', '/auth/sign-up', '/auth/forgot-password', '/auth/verify', '/docs'])
      expect(authRedirect(p, null)).toBeNull()
  })

  it('sends signed-out visitors away from the steps that need a session', () => {
    expect(authRedirect('/auth/complete-profile', null)).toBe('/auth/sign-in')
    expect(authRedirect('/onboarding', null)).toBe('/auth/sign-in')
  })

  it('sends a guest who opens an account-only page to sign in', () => {
    for (const path of ['/missions', '/notifications', '/saved', '/more', '/settings/profile', '/communities/wizkid-fc/me', '/communities/wizkid-fc/xp'])
      expect(authRedirect(path, null)).toBe('/auth/sign-in')
    expect(authRedirect('/missions/other', null)).toBeNull()
  })

  it('sends a guest who opens the lane step of a community to sign in', () => {
    expect(authRedirect('/communities/wizkid-fc/join', null)).toBe('/auth/sign-in')
    expect(authRedirect('/communities/wizkid-fc', null)).toBeNull()
    expect(authRedirect('/communities/wizkid-fc/join/extra', null)).toBeNull()
  })

  it('keeps an unverified session on the verify step', () => {
    expect(authRedirect('/auth/verify', unverified)).toBeNull()
    for (const p of ['/', '/auth', '/auth/sign-in', '/auth/complete-profile', '/onboarding'])
      expect(authRedirect(p, unverified)).toBe('/auth/verify')
  })

  it('keeps a verified session without a profile on the profile step', () => {
    expect(authRedirect('/auth/complete-profile', noProfile)).toBeNull()
    for (const p of ['/', '/auth', '/auth/sign-in', '/auth/sign-up', '/auth/verify', '/auth/reset-password', '/onboarding', '/anything'])
      expect(authRedirect(p, noProfile)).toBe('/auth/complete-profile')
  })

  it('keeps a session that has not finished onboarding on the onboarding step', () => {
    expect(authRedirect('/onboarding', noOnboarding)).toBeNull()
    for (const p of ['/', '/auth', '/auth/sign-in', '/auth/complete-profile', '/anything'])
      expect(authRedirect(p, noOnboarding)).toBe('/onboarding')
    expect(authRedirect('/onboarding', { ...noOnboarding, onboardingStatus: 'not_started' })).toBeNull()
  })

  it('keeps a ready session out of every auth route and the onboarding step', () => {
    for (const p of ['/auth', '/auth/', '/auth/sign-in', '/auth/sign-up', '/auth/forgot-password', '/auth/reset-password', '/auth/verify', '/auth/complete-profile', '/onboarding'])
      expect(authRedirect(p, ready)).toBe('/')
    expect(authRedirect('/', ready)).toBeNull()
  })

  it('does not treat lookalike paths as auth, docs or onboarding', () => {
    expect(authRedirect('/authors', ready)).toBeNull()
    expect(authRedirect('/onboarding-tips', ready)).toBeNull()
    expect(authRedirect('/documents', noProfile)).toBe('/auth/complete-profile')
  })

  it('always leaves /docs open, whatever the session', () => {
    for (const me of [null, unverified, noProfile, noOnboarding, ready]) {
      expect(authRedirect('/docs', me)).toBeNull()
      expect(authRedirect('/docs/', me)).toBeNull()
    }
  })
})

describe('homeView', () => {
  it('shows the app only to a ready account', () => {
    expect(homeView(ready)).toBe('feed')
    expect(isSetUp(ready)).toBe(true)
  })

  it('shows the landing page to guests and to any half-set-up account', () => {
    for (const me of [null, undefined, unverified, noProfile, noOnboarding])
      expect(homeView(me)).toBe('landing')
  })

  it('never shows the app to a verified, complete account that skipped onboarding', () => {
    expect(homeView({ ...ready, onboardingStatus: 'not_started' })).toBe('landing')
  })

  it('is consistent with authRedirect: whoever may stay on / and sees the app is ready', () => {
    for (const me of [null, unverified, noProfile, noOnboarding, ready]) {
      if (homeView(me) === 'feed') expect(authRedirect('/', me)).toBeNull()
      // anyone the guard lets stay on / without being ready is a guest
      if (authRedirect('/', me) === null && me) expect(homeView(me)).toBe('feed')
    }
  })
})

describe('canUseHeldSession', () => {
  const base = { inApp: true, from: '/', to: '/explore', me: ready, guestConfirmed: true, now: Date.parse('2026-12-19T12:00:00Z') }

  it('opens in-app navigation on a fully set-up session, or a guest we have confirmed', () => {
    expect(canUseHeldSession(base)).toBe(true)
    expect(canUseHeldSession({ ...base, me: null })).toBe(true)
  })

  it('always waits for the server on the first load or a hard refresh, and for a guest we never confirmed', () => {
    expect(canUseHeldSession({ ...base, inApp: false })).toBe(false)
    expect(canUseHeldSession({ ...base, me: null, guestConfirmed: false })).toBe(false)
  })

  it('never trusts a half-set-up account', () => {
    for (const me of [unverified, noProfile, noOnboarding]) expect(canUseHeldSession({ ...base, me })).toBe(false)
  })

  it('waits when leaving or entering the steps that change the session', () => {
    expect(canUseHeldSession({ ...base, from: '/auth/sign-in', to: '/' })).toBe(false)
    expect(canUseHeldSession({ ...base, from: '/onboarding', to: '/' })).toBe(false)
    expect(canUseHeldSession({ ...base, me: null, from: '/', to: '/auth/sign-in' })).toBe(false)
    expect(canUseHeldSession({ ...base, me: null, from: '/', to: '/onboarding' })).toBe(false)
  })

  it('stops trusting a session at its own expiry', () => {
    expect(canUseHeldSession({ ...base, me: { ...ready, sessionExpiresAt: '2026-12-19T12:00:01Z' } })).toBe(true)
    expect(canUseHeldSession({ ...base, me: { ...ready, sessionExpiresAt: '2026-12-19T12:00:00Z' } })).toBe(false)
    expect(canUseHeldSession({ ...base, me: { ...ready, sessionExpiresAt: '2026-12-18T00:00:00Z' } })).toBe(false)
  })
})
