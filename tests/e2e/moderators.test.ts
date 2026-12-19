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
const appoint = (star: S, communityId: string, userId: string) => api(`/api/communities/${communityId}/moderators`, { method: 'POST', cookie: star.cookie, body: { userId } })
async function setup3() {
  const a = await admin()
  const { star, communityId } = await talentWithCommunity(a)
  const mod = await member(communityId)
  expect((await appoint(star, communityId, mod.id)).status).toBe(201)
  return { a, star, communityId, mod }
}

describe('lanes', () => {
  it('accepts only the five Figma lanes', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const f = await fan()
    for (const lane of ['rider', 'builder', 'analyst', 'creator', 'mutual'])
      expect((await api(`/api/communities/${communityId}/join`, { method: 'POST', cookie: f.cookie, body: { lane } })).status).toBe(400)
    for (const lane of ['solo_stan', 'fandom_builder', 'community_fan', 'fact_checker', 'shipper']) {
      const g = await fan()
      expect((await api(`/api/communities/${communityId}/join`, { method: 'POST', cookie: g.cookie, body: { lane } })).body.lane).toBe(lane)
    }
  })
})

describe('moderators: appointing', () => {
  it('lets the Star appoint a member, is idempotent, and tells the new moderator', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const first = await appoint(star, communityId, f.id)
    expect(first.status).toBe(201)
    expect(first.body.user.id).toBe(f.id)
    expect((await appoint(star, communityId, f.id)).status).toBe(200)
    const list = await api(`/api/communities/${communityId}/moderators`, { cookie: star.cookie })
    expect(list.body.items.map((m: any) => m.user.id)).toEqual([f.id])
    expect((await api('/api/notifications', { cookie: f.cookie })).body.items.map((n: any) => n.type)).toContain('community.moderator_added')
  })

  it('only members can be appointed, never the Star, and only the Star or an admin can appoint', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const outsider = await fan()
    expect((await appoint(star, communityId, outsider.id)).body.error.details.fields.userId).toBe('not_member')
    const starId = (await sql`select id from "user" where email = ${star.user.email}`)[0]!.id as string
    expect((await appoint(star, communityId, starId)).body.error.details.fields.userId).toBe('is_owner')
    const f = await member(communityId)
    const g = await member(communityId)
    expect((await appoint(f, communityId, g.id)).status).toBe(403)
    expect((await appoint(a, communityId, g.id)).status).toBe(201) // an admin can
  })

  it('caps a community at 10 moderators', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    for (let i = 0; i < 10; i++) expect((await appoint(star, communityId, (await member(communityId)).id)).status).toBe(201)
    const extra = await member(communityId)
    expect((await appoint(star, communityId, extra.id)).status).toBe(409)
  })

  it('stops being a moderator when removed, when stepping down, and when leaving', async () => {
    const { star, communityId, mod } = await setup3()
    const other = await member(communityId)
    await appoint(star, communityId, other.id)
    const third = await member(communityId)
    await appoint(star, communityId, third.id)
    const ids = async () => (await api(`/api/communities/${communityId}/moderators`, { cookie: star.cookie })).body.items.map((m: any) => m.user.id) as string[]
    expect(await ids()).toHaveLength(3)
    expect((await api(`/api/communities/${communityId}/moderators/${mod.id}`, { method: 'DELETE', cookie: star.cookie })).status).toBe(204) // the Star removes
    expect((await api(`/api/communities/${communityId}/moderators/${other.id}`, { method: 'DELETE', cookie: other.cookie })).status).toBe(204) // steps down
    expect((await api(`/api/communities/${communityId}/moderators/${third.id}`, { method: 'DELETE', cookie: other.cookie })).status).toBe(403) // not theirs to remove
    await api(`/api/communities/${communityId}/leave`, { method: 'POST', cookie: third.cookie })
    expect(await ids()).toEqual([])
  })
})

describe('what a moderator can do', () => {
  it('reviews held fan posts, and a plain member cannot', async () => {
    const { a, star, communityId, mod } = await setup3()
    await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: star.cookie, body: { fanPostApproval: 'manual' } })
    const author = await member(communityId)
    const post = await api(`/api/communities/${communityId}/posts`, { method: 'POST', cookie: author.cookie, body: { body: 'A kind and clean post' } })
    expect(post.body.status).toBe('pending_review')
    const plain = await member(communityId)
    expect((await api(`/api/communities/${communityId}/posts/review`, { cookie: plain.cookie })).status).toBe(403)
    const queue = await api(`/api/communities/${communityId}/posts/review`, { cookie: mod.cookie })
    expect(queue.body.items.map((d: any) => d.id)).toContain(post.body.id)
    expect((await api(`/api/drops/${post.body.id}/approve`, { method: 'POST', cookie: plain.cookie })).status).toBeGreaterThanOrEqual(403)
    const approved = await api(`/api/drops/${post.body.id}/approve`, { method: 'POST', cookie: mod.cookie })
    expect(approved.status).toBe(200)
    expect(approved.body.status).toBe('published')
    void a
  })

  it('is told when a post is waiting, together with the Star', async () => {
    const { star, communityId, mod } = await setup3()
    await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: star.cookie, body: { fanPostApproval: 'manual' } })
    const author = await member(communityId)
    await api(`/api/communities/${communityId}/posts`, { method: 'POST', cookie: author.cookie, body: { body: 'Hello everyone' } })
    for (const who of [star, mod])
      expect((await api('/api/notifications', { cookie: who.cookie })).body.items.map((n: any) => n.type)).toContain('post.pending_review')
  })

  it('cannot change community settings or appoint moderators', async () => {
    const { communityId, mod } = await setup3()
    expect((await api(`/api/communities/${communityId}`, { method: 'PATCH', cookie: mod.cookie, body: { fanPostApproval: 'manual' } })).status).toBe(403)
    const other = await member(communityId)
    expect((await appoint(mod, communityId, other.id)).status).toBe(403)
  })

  it('creates missions with a target and reviews completions; progress counts approved ones', async () => {
    const { communityId, mod } = await setup3()
    const body = { communityId, title: 'Stream the new single', xpReward: 20, targetCount: 1000, completionPolicy: { review: 'auto', proof: 'none' } }
    const plain = await member(communityId)
    expect((await api('/api/missions', { method: 'POST', cookie: plain.cookie, body })).status).toBe(403)
    const made = await api('/api/missions', { method: 'POST', cookie: mod.cookie, body })
    expect(made.status).toBe(201)
    expect(made.body).toMatchObject({ targetCount: 1000, completedCount: 0 })
    expect((await api('/api/missions', { method: 'POST', cookie: mod.cookie, body: { ...body, targetCount: 0 } })).status).toBe(400)
    const noTarget = await api('/api/missions', { method: 'POST', cookie: mod.cookie, body: { ...body, targetCount: undefined } })
    expect(noTarget.body.targetCount).toBeNull()
    expect((await api(`/api/missions/${made.body.id}/completions`, { method: 'POST', cookie: plain.cookie, body: {} })).status).toBe(201)
    const one = await api(`/api/missions/${made.body.id}`)
    expect(one.body).toMatchObject({ targetCount: 1000, completedCount: 1 })
    const list = await api(`/api/missions?communityId=${communityId}`)
    expect(list.body.items.find((m: any) => m.id === made.body.id)).toMatchObject({ completedCount: 1 })
    expect((await api(`/api/missions/${made.body.id}/completions`, { cookie: mod.cookie })).status).toBe(200)
  })
})
