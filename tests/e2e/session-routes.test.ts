import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { fetch, setup, url } from '@nuxt/test-utils/e2e'
import { sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

// What each experience puts in the HTML of `/`.
const LANDING = 'Find Your People'
const FEED = 'Your feed will appear here'

const page = (path: string, cookie?: string) =>
  fetch(path, { redirect: 'manual', headers: cookie ? { cookie } : {} })

/** A verified, signed-in account at the given stage (the helper's accounts start with a profile, so set it explicitly). */
async function sessionAt(stage: 'verified' | 'profile' | 'ready') {
  const s = await verifiedSession()
  const complete = stage !== 'verified'
  await sql`update "user" set username = ${complete ? s.user.username : null}, date_of_birth = ${complete ? s.user.dateOfBirth : null},
    onboarding_status = ${stage === 'ready' ? 'completed' : 'not_started'} where email = ${s.user.email}`
  return s.cookie
}

async function expectRedirect(path: string, to: string, cookie?: string) {
  const res = await page(path, cookie)
  expect(res.status, `${path} should redirect`).toBe(302)
  expect(new URL(res.headers.get('location')!, 'http://x').pathname).toBe(to)
}

describe('/ : one address, two experiences', () => {
  it('shows the landing page, and never the app, to a guest', async () => {
    const res = await page('/')
    const html = await res.text()
    expect(res.status).toBe(200)
    expect(html).toContain(LANDING)
    expect(html).not.toContain(FEED)
  })

  it('shows the app, and never the landing page, to a ready account', async () => {
    const res = await page('/', await sessionAt('ready'))
    const html = await res.text()
    expect(res.status).toBe(200)
    expect(html).toContain(FEED)
    expect(html).not.toContain(LANDING)
  })

  it('is never cacheable or shared between visitors', async () => {
    for (const cookie of [undefined, await sessionAt('ready')]) {
      const res = await page('/', cookie)
      expect(res.headers.get('cache-control')).toContain('no-store')
      expect(res.headers.get('cache-control')).toContain('private')
      expect(res.headers.get('vary')?.toLowerCase()).toContain('cookie')
    }
    // The session answer itself.
    expect((await page('/api/me')).headers.get('cache-control')).toContain('no-store')
  })

  it('keeps giving a ready account the app on every request', async () => {
    const cookie = await sessionAt('ready')
    for (let i = 0; i < 3; i++) expect(await (await page('/', cookie)).text()).toContain(FEED)
  })
})

describe('half set-up accounts are sent to their next step', () => {
  it('verified, no profile → complete-profile, from / and every auth route', async () => {
    const cookie = await sessionAt('verified')
    for (const path of ['/', '/auth', '/auth/sign-in', '/auth/sign-up', '/onboarding'])
      await expectRedirect(path, '/auth/complete-profile', cookie)
    expect((await page('/auth/complete-profile', cookie)).status).toBe(200)
  })

  it('profile done, onboarding not → onboarding', async () => {
    const cookie = await sessionAt('profile')
    for (const path of ['/', '/auth', '/auth/sign-in', '/auth/complete-profile'])
      await expectRedirect(path, '/onboarding', cookie)
    expect((await page('/onboarding', cookie)).status).toBe(200)
  })
})

describe('a ready account stays out of the auth pages', () => {
  it('redirects every auth route and onboarding to /', async () => {
    const cookie = await sessionAt('ready')
    for (const path of ['/auth', '/auth/sign-in', '/auth/sign-up', '/auth/forgot-password', '/auth/reset-password', '/auth/verify', '/auth/complete-profile', '/onboarding'])
      await expectRedirect(path, '/', cookie)
  })
})

describe('guests', () => {
  it('can use the auth pages but not the steps that need a session', async () => {
    for (const path of ['/auth', '/auth/sign-in', '/auth/sign-up', '/auth/forgot-password'])
      expect((await page(path)).status).toBe(200)
    await expectRedirect('/auth/complete-profile', '/auth/sign-in')
    await expectRedirect('/onboarding', '/auth/sign-in')
  })

  it('can always open /docs, signed in or not', async () => {
    expect((await page('/docs')).status).toBe(200)
    expect((await page('/docs', await sessionAt('ready'))).status).toBe(200)
  })

  it('tells the app when the sign-in ends, so it never trusts a held session past that moment', async () => {
    const { cookie } = await verifiedSession()
    const res = await fetch('/api/me', { headers: { cookie } })
    const me = await res.json() as { sessionExpiresAt: string }
    expect(res.status).toBe(200)
    expect(new Date(me.sessionExpiresAt).getTime()).toBeGreaterThan(Date.now())
  })

  it('keeps a fan signed in for 30 days, or until the browser closes when "keep me signed in" is off', async () => {
    const { user } = await verifiedSession()
    const signIn = (rememberMe: boolean) => fetch('/api/auth/sign-in/email', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: url('/').replace(/\/$/, '') },
      body: JSON.stringify({ email: user.email, password: user.password, rememberMe }),
    })
    const sessionCookie = (res: Response) => res.headers.getSetCookie().find(c => c.includes('session_token='))!
    const kept = await signIn(true)
    expect(kept.status).toBe(200)
    expect(sessionCookie(kept)).toMatch(/Max-Age=2592000/i) // 30 days
    const notKept = await signIn(false)
    expect(notKept.status).toBe(200)
    expect(sessionCookie(notKept)).not.toMatch(/Max-Age|Expires/i) // gone when the browser closes
    const [row] = await sql`select min(extract(epoch from s.expires_at - s.created_at)) as shortest, max(extract(epoch from s.expires_at - s.created_at)) as longest from session s join "user" u on u.id = s.user_id where u.email = ${user.email}`
    expect(Number(row!.shortest)).toBeLessThanOrEqual(86_400 + 60) // not kept: one day on the server too
    expect(Number(row!.longest)).toBeGreaterThanOrEqual(29 * 86_400) // kept: about 30 days
  })
})
