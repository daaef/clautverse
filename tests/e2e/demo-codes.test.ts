import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, newUser, signUp, sql, testEnv, verifiedSession } from './helpers'

// DEMO MODE (temporary): delete this file together with the demo endpoint.
await setup({
  rootDir: fileURLToPath(new URL('../..', import.meta.url)),
  server: true,
  browser: false,
  env: { ...testEnv, NUXT_PUBLIC_DEMO_MODE: 'true' },
})
afterAll(() => sql.end())

const get = (email: string, cookie?: string) => api(`/api/demo/codes?email=${encodeURIComponent(email)}`, { cookie })
const getEmails = (to: string, cookie?: string) => api(`/api/demo/emails?to=${encodeURIComponent(to)}`, { cookie })

async function adminCookie() {
  const s = await verifiedSession()
  await sql`update "user" set roles = 'fan,super_admin' where email = ${s.user.email}`
  return s.cookie
}

describe('demo codes endpoint (demo mode on)', () => {
  it('is only for a signed-in admin', async () => {
    expect((await get('someone@example.com')).status).toBe(401)
    expect((await getEmails('someone@example.com')).status).toBe(401)
    const fan = await verifiedSession()
    expect((await get('someone@example.com', fan.cookie)).status).toBe(403)
    expect((await getEmails('someone@example.com', fan.cookie)).status).toBe(403)
  })

  it('returns the verification code and account state, then the reset code', async () => {
    const u = newUser()
    const admin = await adminCookie()

    const before = await get(u.email, admin)
    expect(before.status).toBe(200)
    expect(before.body).toMatchObject({ demo: true, user: { exists: false }, codes: [] })

    await signUp({ email: u.email, password: u.password, name: u.name })
    const after = await get(u.email, admin)
    const verification = after.body.codes.find((c: { type: string }) => c.type === 'email-verification')
    expect(after.body.user).toMatchObject({ exists: true, emailVerified: false, profileComplete: false })
    expect(verification.code).toMatch(/^\d{6}$/)

    // The revealed code really verifies the email.
    const ok = await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: { origin: 'http://localhost' }, body: { email: u.email, otp: verification.code } })
    expect(ok.status).toBe(200)

    await api('/api/auth/email-otp/request-password-reset', { method: 'POST', headers: { origin: 'http://localhost' }, body: { email: u.email } })
    const reset = (await get(u.email, admin)).body.codes.find((c: { type: string }) => c.type === 'forget-password')
    expect(reset.code).toMatch(/^\d{6}$/)
  })

  it('returns the emails sent to an address', async () => {
    const u = newUser()
    const admin = await adminCookie()

    expect((await getEmails(u.email, admin)).body.emails).toEqual([])

    await signUp({ email: u.email, password: u.password, name: u.name })
    const res = await getEmails(u.email.toUpperCase(), admin) // lookup ignores case
    expect(res.status).toBe(200)
    expect(res.body.emails[0].subject).toBe('Your Clautverse verification code')
    expect(res.body.emails[0].text).toMatch(/\b\d{6}\b/)
  })

  it('validates the email query', async () => {
    expect((await get('not-an-email', await adminCookie())).status).toBe(400)
  })
})
