import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, catalog, sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

type S = Awaited<ReturnType<typeof verifiedSession>>
async function fan() {
  const s = await verifiedSession()
  await sql`update "user" set onboarding_status = 'completed' where email = ${s.user.email}`
  return s
}
async function admin() {
  const s = await fan()
  await sql`update "user" set roles = 'fan,super_admin' where email = ${s.user.email}`
  return s
}
async function talentWithCommunity(a: S) {
  const t = await fan()
  const { realityTv } = await catalog()
  const app = await api('/api/talent-applications', { method: 'POST', cookie: t.cookie, body: { categoryId: realityTv.id, displayName: `Star ${Math.random()}`, bio: 'Hi', links: [] } })
  await api(`/api/admin/applications/${app.body.id}/accept`, { method: 'POST', cookie: a.cookie, body: {} })
  const [c] = await sql`select c.id from community c join talent tl on tl.id = c.owner_talent_id join "user" u on u.id = tl.user_id where u.email = ${t.user.email}`
  return { star: t, communityId: c!.id as string }
}
async function member(communityId: string) {
  const f = await fan()
  expect((await api(`/api/communities/${communityId}/join`, { method: 'POST', cookie: f.cookie, body: { lane: 'solo_stan' } })).status).toBe(201)
  return f
}
const write = (s: S | null, communityId: string, text: string, headers?: Record<string, string>) =>
  api(`/api/communities/${communityId}/posts`, { method: 'POST', cookie: s?.cookie, body: { body: text }, headers })
const timeline = async (communityId: string, s?: S) => (await api(`/api/communities/${communityId}/drops`, { cookie: s?.cookie })).body.items as any[]
const notificationTypes = async (s: S) => (await api('/api/notifications', { cookie: s.cookie })).body.items.map((n: any) => n.type) as string[]

describe('fan posts (automatic check, then the community setting)', () => {
  it('publishes a clean post straight away, as the fan and not as the Star', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const res = await write(f, communityId, 'Best finale ever, I am still screaming 😂')
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ status: 'published', byStar: false, body: 'Best finale ever, I am still screaming 😂', author: { id: expect.any(String) } })
    expect((await timeline(communityId, f)).find(d => d.id === res.body.id)).toMatchObject({ locked: false, byStar: false })
  })

  it('only members can post; guests, outsiders and the Star cannot use this route', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    expect((await write(null, communityId, 'hi')).status).toBe(401)
    const outsider = await fan()
    expect((await write(outsider, communityId, 'hi')).body.error.details.reason).toBe('not_member')
    expect((await write(star, communityId, 'hi')).status).toBe(403)
  })

  it('rejects an empty or oversized post', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    expect((await write(f, communityId, '   ')).body.error.code).toBe('VALIDATION_FAILED')
    expect((await write(f, communityId, 'x'.repeat(2001))).body.error.code).toBe('VALIDATION_FAILED')
  })

  it('holds a flagged post for the Star: hidden from everyone, the Star is told', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const res = await write(f, communityId, 'this is total shit')
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ status: 'pending_review', reviewReason: 'auto_flagged' })
    expect((await timeline(communityId, f)).some(d => d.id === res.body.id)).toBe(false)
    expect((await timeline(communityId)).some(d => d.id === res.body.id)).toBe(false)
    expect((await api(`/api/drops/${res.body.id}`, { cookie: f.cookie })).body.status).toBe('pending_review') // the author can still see it
    expect((await api(`/api/drops/${res.body.id}`, { cookie: (await fan()).cookie })).status).toBe(404)
    expect(await notificationTypes(star)).toContain('post.pending_review')
  })

  it('lets only the Star or an admin read the review queue', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const held = await write(f, communityId, 'what the f u c k')
    expect((await api(`/api/communities/${communityId}/posts/review`, { cookie: f.cookie })).status).toBe(403)
    expect((await api(`/api/communities/${communityId}/posts/review`)).status).toBe(401)
    for (const who of [star, a]) {
      const q = await api(`/api/communities/${communityId}/posts/review`, { cookie: who.cookie })
      expect(q.status).toBe(200)
      expect(q.body.items.map((d: any) => d.id)).toContain(held.body.id)
    }
  })

  it('approving publishes the post and tells the author; only staff can decide', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const held = (await write(f, communityId, 'you are shit')).body
    expect((await api(`/api/drops/${held.id}/approve`, { method: 'POST', cookie: f.cookie })).status).toBe(403)
    const ok = await api(`/api/drops/${held.id}/approve`, { method: 'POST', cookie: star.cookie })
    expect(ok.status).toBe(200)
    expect(ok.body.status).toBe('published')
    expect((await timeline(communityId, f)).some(d => d.id === held.id)).toBe(true)
    expect(await notificationTypes(f)).toContain('post.approved')
    expect((await api(`/api/drops/${held.id}/approve`, { method: 'POST', cookie: star.cookie })).body.error.code).toBe('INVALID_STATE')
    const [row] = await sql`select reviewed_by from drop where id = ${held.id}`
    expect(row!.reviewed_by).toBeTruthy()
  })

  it('rejecting keeps the post hidden and tells the author without saying why', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const held = (await write(f, communityId, 'you are shit')).body
    const no = await api(`/api/drops/${held.id}/reject`, { method: 'POST', cookie: a.cookie })
    expect(no.status).toBe(200)
    expect(no.body.status).toBe('rejected')
    expect((await timeline(communityId, f)).some(d => d.id === held.id)).toBe(false)
    const notes = (await api('/api/notifications', { cookie: f.cookie })).body.items.filter((n: any) => n.type === 'post.rejected')
    expect(notes).toHaveLength(1)
    expect(JSON.stringify(notes[0])).not.toMatch(/flag|offensive/i)
  })

  it('"manual" approval holds even clean posts, and only the Star or an admin can change the setting', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    expect((await api(`/api/communities/${communityId}`)).body.fanPostApproval).toBe('auto')
    expect((await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: f.cookie, body: { fanPostApproval: 'manual' } })).status).toBe(403)
    expect((await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: star.cookie, body: { fanPostApproval: 'manual' } })).body.fanPostApproval).toBe('manual')
    const res = await write(f, communityId, 'A perfectly nice post')
    expect(res.body).toMatchObject({ status: 'pending_review', reviewReason: 'manual_approval' })
    expect((await timeline(communityId, f)).some(d => d.id === res.body.id)).toBe(false)
    await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: star.cookie, body: { fanPostApproval: 'auto' } })
    expect((await write(f, communityId, 'Another nice post')).body.status).toBe('published')
  })

  it('replays an idempotent request instead of posting twice', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const h = { 'idempotency-key': `k-${Math.random()}` }
    const first = await write(f, communityId, 'once only', h)
    const again = await write(f, communityId, 'once only', h)
    expect(again.body.id).toBe(first.body.id)
    expect((await timeline(communityId, f)).filter(d => d.body === 'once only')).toHaveLength(1)
  })

  it('splits the timeline into fan posts and the Star\'s own posts, and finds the Originals-only ones', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const fanPost = await write(f, communityId, 'Fan post for the split')
    const drop = (body: object) => api('/api/drops', { method: 'POST', cookie: star.cookie, body: { communityId, type: 'text', publishNow: true, ...body } })
    const open = await drop({ body: 'Star post', audience: 'members' })
    const orig = await drop({ body: 'Originals only', audience: 'originals_only' })
    const ids = async (q: string) => ((await api(`/api/communities/${communityId}/drops?${q}`, { cookie: star.cookie })).body.items as any[]).map(d => d.id)
    expect(await ids('by=fan')).toEqual([fanPost.body.id])
    expect((await ids('by=star')).sort()).toEqual([open.body.id, orig.body.id].sort())
    expect(await ids('audience=originals_only')).toEqual([orig.body.id])
    const detail = await api(`/api/communities/${communityId}`)
    expect(detail.status).toBe(200)
    const bySlug = await api(`/api/communities/slug/${(await sql`select slug from community where id = ${communityId}`)[0]!.slug}`)
    expect(bySlug.body.originalsPosts).toBe(1)
  })
})
