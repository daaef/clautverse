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


const submit = (s: S, communityId: string, body: object = {}) =>
  api(`/api/communities/${communityId}/live-watches`, { method: 'POST', cookie: s.cookie, body: { title: 'Match day', link: 'https://example.com/watch/123', ...body } })
const types = async (s: S) => ((await api('/api/notifications', { cookie: s.cookie })).body.items as any[]).map(n => n.type)

describe('fan live watches (an external link, reviewed before it shows)', () => {
  it('holds a member\'s live watch for review and keeps it out of the lists', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const res = await submit(f, communityId)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ status: 'pending_review', link: 'https://example.com/watch/123' })
    const parties = (await api(`/api/watch-parties?communityId=${communityId}`)).body.items
    expect(parties.map((p: any) => p.id)).not.toContain(res.body.id)
    const queue = await api(`/api/communities/${communityId}/live-watches/review`, { cookie: star.cookie })
    expect(queue.body.items.map((p: any) => p.id)).toEqual([res.body.id])
    expect(await types(star)).toContain('watch_party.pending_review')
    expect((await api(`/api/communities/${communityId}/live-watches/review`, { cookie: f.cookie })).status).toBe(403)
  })

  it('only members can add one, and it must be an https link', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const outsider = await fan()
    expect((await submit(outsider, communityId)).body.error.details.reason).toBe('not_member')
    const f = await member(communityId)
    expect((await submit(f, communityId, { link: 'http://example.com' })).status).toBe(400)
    expect((await submit(f, communityId, { link: 'javascript:alert(1)' })).status).toBe(400)
  })

  it('goes live when a moderator approves, and everyone in the community is told', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const mod = await member(communityId)
    await api(`/api/communities/${communityId}/moderators`, { method: 'POST', cookie: star.cookie, body: { userId: mod.id } })
    const author = await member(communityId)
    const other = await member(communityId)
    const res = await submit(author, communityId)
    const plain = await member(communityId)
    expect((await api(`/api/watch-parties/${res.body.id}/approve`, { method: 'POST', cookie: plain.cookie })).status).toBe(403)
    const approved = await api(`/api/watch-parties/${res.body.id}/approve`, { method: 'POST', cookie: mod.cookie })
    expect(approved.status).toBe(200)
    expect(approved.body.status).toBe('live')
    expect((await api(`/api/watch-parties?communityId=${communityId}`)).body.items.map((p: any) => p.id)).toContain(res.body.id)
    expect(await types(author)).toContain('watch_party.approved')
    expect(await types(other)).toContain('watch_party.created')
    expect((await api(`/api/watch-parties/${res.body.id}/approve`, { method: 'POST', cookie: mod.cookie })).status).toBe(409) // already decided
  })

  it('stays hidden when rejected, and the author is told without a reason', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const res = await submit(f, communityId)
    const rejected = await api(`/api/watch-parties/${res.body.id}/reject`, { method: 'POST', cookie: star.cookie })
    expect(rejected.body.status).toBe('rejected')
    expect((await api(`/api/watch-parties?communityId=${communityId}`)).body.items.map((p: any) => p.id)).not.toContain(res.body.id)
    expect(await types(f)).toContain('watch_party.rejected')
  })

  it('publishes the Star\'s own at once, and caps a member at two waiting', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    expect((await submit(star, communityId)).body.status).toBe('live')
    const f = await member(communityId)
    expect((await submit(f, communityId)).status).toBe(201)
    expect((await submit(f, communityId)).status).toBe(201)
    expect((await submit(f, communityId)).status).toBe(409)
  })
})
