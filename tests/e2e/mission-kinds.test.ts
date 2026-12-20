import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, catalog, sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

type S = Awaited<ReturnType<typeof verifiedSession>> & { id: string }
async function fan(): Promise<S> {
  const s = await verifiedSession()
  await sql`update "user" set onboarding_status = 'completed' where email = ${s.user.email}`
  const [{ id }] = await sql`select id from "user" where email = ${s.user.email}`
  return { ...s, id: id as string }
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


const starPost = (star: S, communityId: string, body: string) =>
  api('/api/drops', { method: 'POST', cookie: star.cookie, body: { communityId, type: 'text', body, audience: 'members', publishNow: true } })
const mission = (star: S, body: object) =>
  api('/api/missions', { method: 'POST', cookie: star.cookie, body: { title: 'Do the thing', xpReward: 20, completionPolicy: { review: 'auto', proof: 'none' }, ...body } })
const xpIn = async (s: S, communityId: string) => (await api(`/api/communities/${communityId}/me`, { cookie: s.cookie })).body.xp as number

describe('missions that complete themselves', () => {
  it('finishes a reply mission when the fan replies, once, and refuses a plain completion', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const welcome = await starPost(star, communityId, 'Welcome! Tell us your favourite moment.')
    const m = await mission(star, { communityId, title: 'Introduce yourself', kind: 'reply', targetDropId: welcome.body.id })
    expect(m.status).toBe(201)
    expect(m.body).toMatchObject({ kind: 'reply', targetDropId: welcome.body.id })
    const f = await member(communityId)
    const direct = await api(`/api/missions/${m.body.id}/completions`, { method: 'POST', cookie: f.cookie, body: {} })
    expect(direct.status).toBe(409) // Go does not complete it: the reply does
    expect(await xpIn(f, communityId)).toBe(0)
    const other = await starPost(star, communityId, 'A different post')
    await api(`/api/drops/${other.body.id}/replies`, { method: 'POST', cookie: f.cookie, body: { body: 'Wrong post' } })
    expect(await xpIn(f, communityId)).toBe(0)
    expect((await api(`/api/drops/${welcome.body.id}/replies`, { method: 'POST', cookie: f.cookie, body: { body: 'The finale night!' } })).status).toBe(201)
    expect(await xpIn(f, communityId)).toBe(20)
    await api(`/api/drops/${welcome.body.id}/replies`, { method: 'POST', cookie: f.cookie, body: { body: 'And one more' } })
    expect(await xpIn(f, communityId)).toBe(20) // once only
    expect((await api(`/api/missions/${m.body.id}`, { cookie: f.cookie })).body.viewerCompletion.status).toBe('approved')
    expect((await api('/api/notifications', { cookie: f.cookie })).body.items.map((n: any) => n.type)).toContain('mission.completion_approved')
  })

  it('finishes a post mission when the post is published, or once a held post is approved', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const m = await mission(star, { communityId, title: 'Say hi', kind: 'post' })
    const quick = await member(communityId)
    await api(`/api/communities/${communityId}/posts`, { method: 'POST', cookie: quick.cookie, body: { body: 'Hello everyone, nice to be here' } })
    expect(await xpIn(quick, communityId)).toBe(20)

    await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: star.cookie, body: { fanPostApproval: 'manual' } })
    const held = await member(communityId)
    const post = await api(`/api/communities/${communityId}/posts`, { method: 'POST', cookie: held.cookie, body: { body: 'Hi from a new fan' } })
    expect(post.body.status).toBe('pending_review')
    expect(await xpIn(held, communityId)).toBe(0) // not until the post is out
    await api(`/api/drops/${post.body.id}/approve`, { method: 'POST', cookie: star.cookie })
    expect(await xpIn(held, communityId)).toBe(20)
    void m
  })

  it('checks what a reply or post mission needs when it is created', async () => {
    const a = await admin()
    const first = await talentWithCommunity(a)
    const second = await talentWithCommunity(a)
    const elsewhere = await starPost(second.star, second.communityId, 'Another community')
    expect((await mission(first.star, { communityId: first.communityId, kind: 'reply' })).status).toBe(400)
    expect((await mission(first.star, { communityId: first.communityId, kind: 'reply', targetDropId: elsewhere.body.id })).status).toBe(400)
    expect((await mission(first.star, { communityId: first.communityId, kind: 'post', targetDropId: elsewhere.body.id })).status).toBe(400)
    // A self-reported mission still works the old way.
    const self = await mission(first.star, { communityId: first.communityId })
    expect(self.body.kind).toBe('self')
  })
})
