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


const post = (star: S, communityId: string, body: object) => api('/api/drops', { method: 'POST', cookie: star.cookie, body: { communityId, type: 'text', publishNow: true, ...body } })

describe('bookmarks and search inside a community', () => {
  it('saves and removes a post, and lists my saved posts with their community', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const d = await post(star, communityId, { body: 'Something worth keeping', audience: 'members' })
    expect((await api(`/api/drops/${d.body.id}/bookmark`, { method: 'PUT', cookie: f.cookie })).status).toBe(200)
    expect((await api(`/api/drops/${d.body.id}/bookmark`, { method: 'PUT', cookie: f.cookie })).status).toBe(200) // twice is fine
    const timeline = (await api(`/api/communities/${communityId}/drops`, { cookie: f.cookie })).body.items
    expect(timeline.find((x: any) => x.id === d.body.id).viewerBookmarked).toBe(true)
    const saved = await api('/api/me/bookmarks', { cookie: f.cookie })
    expect(saved.body.items.map((x: any) => x.id)).toEqual([d.body.id])
    expect(saved.body.items[0].community).toHaveProperty('slug')
    await api(`/api/drops/${d.body.id}/bookmark`, { method: 'DELETE', cookie: f.cookie })
    expect((await api('/api/me/bookmarks', { cookie: f.cookie })).body.items).toEqual([])
  })

  it('does not let someone save a post they cannot read, and a guest cannot save at all', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const d = await post(star, communityId, { body: 'Members only words', audience: 'members' })
    const outsider = await fan()
    expect((await api(`/api/drops/${d.body.id}/bookmark`, { method: 'PUT', cookie: outsider.cookie })).status).toBe(403)
    expect((await api(`/api/drops/${d.body.id}/bookmark`, { method: 'PUT' })).status).toBe(401)
  })

  it('searches only what the viewer may read', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    await post(star, communityId, { body: 'The jollof recipe for everyone', audience: 'public' })
    await post(star, communityId, { body: 'Secret jollof tweak for Originals', audience: 'originals_only' })
    const f = await member(communityId) // first member: holds an Original number
    const late = await fan()
    expect((await api(`/api/communities/${communityId}/drops?q=jollof`, { cookie: late.cookie })).body.items.map((x: any) => x.body)).toEqual(['The jollof recipe for everyone'])
    const found = (await api(`/api/communities/${communityId}/drops?q=jollof`, { cookie: f.cookie })).body.items.map((x: any) => x.body)
    expect(found).toContain('Secret jollof tweak for Originals')
    expect((await api(`/api/communities/${communityId}/drops?q=j`)).status).toBe(400) // too short
  })
})
