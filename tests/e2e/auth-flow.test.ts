import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup, url } from '@nuxt/test-utils/e2e'
import { api, newUser, signUp, sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

const origin = { origin: url('/').replace(/\/$/, '') }

async function otpFor(email: string) {
  const [row] = await sql<{ value: string }[]>`select value from verification where identifier like ${`%${email}`} order by created_at desc limit 1`
  return row!.value.split(':')[0]!
}

describe('sign-up → 6-digit code → complete profile', () => {
  it('lets a user sign up with only email and password', async () => {
    const { email, password, name } = newUser()
    const res = await signUp({ email, password, name })
    expect(res.status).toBe(200)
    const [row] = await sql`select username, date_of_birth from "user" where email = ${email}`
    expect(row).toMatchObject({ username: null, date_of_birth: null })
  })

  it('verifies the email with the code, signs the user in, then completes the profile', async () => {
    const { email, password, name } = newUser()
    await signUp({ email, password, name })

    const bad = await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: origin, body: { email, otp: '000000' } })
    expect(bad.status).toBe(400)

    const ok = await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: origin, body: { email, otp: await otpFor(email) } })
    expect(ok.status).toBe(200)
    const cookie = ok.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    expect(cookie).not.toBe('')

    const before = await api('/api/me', { cookie })
    expect(before.status).toBe(200)
    expect(before.body).toMatchObject({ username: null, profileComplete: false, emailVerified: true })

    const username = `fan_${Date.now().toString(36)}`
    const done = await api('/api/me', { method: 'PATCH', cookie, headers: origin, body: { username, dateOfBirth: '1995-05-05' } })
    expect(done.status).toBe(200)
    expect(done.body).toMatchObject({ username, profileComplete: true })

    // The date of birth is set once; the first username does not start the 30-day change lock.
    const again = await api('/api/me', { method: 'PATCH', cookie, headers: origin, body: { dateOfBirth: '1990-01-01' } })
    expect(again.status).toBe(409)
    const rename = await api('/api/me', { method: 'PATCH', cookie, headers: origin, body: { username: `${username}_2` } })
    expect(rename.status).toBe(200)
  })

  it('rejects an under-age date of birth at Complete Profile', async () => {
    const { email, password, name } = newUser()
    await signUp({ email, password, name })
    const ok = await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: origin, body: { email, otp: await otpFor(email) } })
    const cookie = ok.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    const res = await api('/api/me', { method: 'PATCH', cookie, headers: origin, body: { username: `kid_${Date.now().toString(36)}`, dateOfBirth: '2015-01-01' } })
    expect(res.status).toBe(403)
  })
})

describe('forgot password with a 6-digit code', () => {
  async function verifiedUser() {
    const u = newUser()
    await signUp({ email: u.email, password: u.password, name: u.name })
    await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: origin, body: { email: u.email, otp: await otpFor(u.email) } })
    return u
  }
  const signIn = (email: string, password: string) => api('/api/auth/sign-in/email', { method: 'POST', headers: origin, body: { email, password } })

  it('resets the password with the emailed code', async () => {
    const u = await verifiedUser()
    const ask = await api('/api/auth/email-otp/request-password-reset', { method: 'POST', headers: origin, body: { email: u.email } })
    expect(ask.status).toBe(200)

    const bad = await api('/api/auth/email-otp/reset-password', { method: 'POST', headers: origin, body: { email: u.email, otp: '000000', password: 'brand-new-pass-1' } })
    expect(bad.status).toBe(400)

    const ok = await api('/api/auth/email-otp/reset-password', { method: 'POST', headers: origin, body: { email: u.email, otp: await otpFor(u.email), password: 'brand-new-pass-1' } })
    expect(ok.status).toBe(200)

    expect((await signIn(u.email, u.password)).status).toBe(401)
    expect((await signIn(u.email, 'brand-new-pass-1')).status).toBe(200)
  })

  it('answers the same for an unknown email (no account enumeration)', async () => {
    const res = await api('/api/auth/email-otp/request-password-reset', { method: 'POST', headers: origin, body: { email: `nobody${Date.now()}@example.com` } })
    expect(res.status).toBe(200)
  })
})

describe('friendly error messages', () => {
  it('uses plain language for auth errors', async () => {
    const u = newUser()
    await signUp({ email: u.email, password: u.password, name: u.name })

    const code = await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: origin, body: { email: u.email, otp: '000000' } })
    expect(code.body.message).toBe('That code isn’t correct. Check it and try again.')

    const login = await api('/api/auth/sign-in/email', { method: 'POST', headers: origin, body: { email: 'nobody@example.com', password: 'whatever-123' } })
    expect(login.body.message).toBe('That email and password don’t match. Check them and try again.')

    // A duplicate sign-up looks like a normal one (no account enumeration), so there is no error text to show.
    const dup = await signUp({ email: u.email, password: u.password, name: u.name })
    expect(dup.status).toBe(200)
  })

  it('uses plain language for field validation errors', async () => {
    const u = newUser()
    await signUp({ email: u.email, password: u.password, name: u.name })
    const ok = await api('/api/auth/email-otp/verify-email', { method: 'POST', headers: origin, body: { email: u.email, otp: await otpFor(u.email) } })
    const cookie = ok.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    const res = await api('/api/me', { method: 'PATCH', cookie, headers: origin, body: { displayName: '' } })
    expect(res.status).toBe(400)
    expect(res.body.error.details.fields.displayName).toBe('This field can’t be empty.')
  })
})

describe('demo endpoint (demo mode off, the default)', () => {
  it('does not exist unless demo mode is on', async () => {
    expect((await api('/api/demo/codes?email=someone@example.com')).status).toBe(404)
  })
})

describe('sign out', () => {
  it('ends the session when sent as a JSON POST', async () => {
    const { cookie } = await verifiedSession()
    expect((await api('/api/me', { cookie })).status).toBe(200)

    const out = await api('/api/auth/sign-out', { method: 'POST', cookie, headers: origin, body: {} })
    expect(out.status).toBe(200)
    const cleared = out.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
    expect((await api('/api/me', { cookie: cleared || 'x=1' })).status).toBe(401)
  })
})
