import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

describe('Send Feedback', () => {
  it('takes feedback from a signed-in fan and shows it to admins only', async () => {
    const { cookie } = await verifiedSession()
    const sent = await api('/api/feedback', { method: 'POST', cookie, body: { kind: 'idea', message: 'Please add dark mode for the docs.' } })
    expect(sent.status).toBe(201)
    expect(sent.body).toMatchObject({ kind: 'idea' })
    expect((await api('/api/admin/feedback', { cookie })).status).toBe(403)
    const adminSession = await verifiedSession()
    await sql`update "user" set roles = 'fan,super_admin' where email = ${adminSession.user.email}`
    const list = await api('/api/admin/feedback', { cookie: adminSession.cookie })
    expect(list.status).toBe(200)
    expect(list.body.items.map((f: any) => f.message)).toContain('Please add dark mode for the docs.')
  })

  it('refuses guests, empty or oversized messages and unknown kinds', async () => {
    expect((await api('/api/feedback', { method: 'POST', body: { kind: 'idea', message: 'hello there' } })).status).toBe(401)
    const { cookie } = await verifiedSession()
    expect((await api('/api/feedback', { method: 'POST', cookie, body: { kind: 'idea', message: ' ' } })).status).toBe(400)
    expect((await api('/api/feedback', { method: 'POST', cookie, body: { kind: 'idea', message: 'x'.repeat(1001) } })).status).toBe(400)
    expect((await api('/api/feedback', { method: 'POST', cookie, body: { kind: 'rant', message: 'something long enough' } })).status).toBe(400)
  })
})
