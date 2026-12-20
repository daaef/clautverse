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


describe('my place in a community', () => {
  it('shows lane, XP earned here, tier, activity and badges', async () => {
    const a = await admin()
    const { star, communityId } = await talentWithCommunity(a)
    const f = await member(communityId)
    const fresh = await api(`/api/communities/${communityId}/me`, { cookie: f.cookie })
    expect(fresh.status).toBe(200)
    expect(fresh.body).toMatchObject({ lane: { code: 'solo_stan' }, xp: 0, tier: { key: 'lurker', next: { name: 'Supporter' } }, activity: { posts: 0, missions: 0, xp: 0 } })
    expect(fresh.body.badges.map((b: any) => [b.key, b.earned])).toEqual([['lurker', true], ['supporter', false], ['soldier', false], ['general', false], ['superfan', false]])

    const mission = await api('/api/missions', { method: 'POST', cookie: star.cookie, body: { communityId, title: 'Say hi', xpReward: 20, completionPolicy: { review: 'auto', proof: 'none' } } })
    expect((await api(`/api/missions/${mission.body.id}/completions`, { method: 'POST', cookie: f.cookie, body: {} })).status).toBe(201)
    await api(`/api/communities/${communityId}/posts`, { method: 'POST', cookie: f.cookie, body: { body: 'Hello everyone, happy to be here' } })
    const after = await api(`/api/communities/${communityId}/me`, { cookie: f.cookie })
    expect(after.body).toMatchObject({ xp: 20, activity: { posts: 1, missions: 1, xp: 20 } })
    expect(after.body.tier.progress).toBeCloseTo(0.2)
    expect(after.body.xpEntries).toEqual([expect.objectContaining({ amount: 20, title: 'Say hi' })])
  })

  it('is only for members', async () => {
    const a = await admin()
    const { communityId } = await talentWithCommunity(a)
    const outsider = await fan()
    expect((await api(`/api/communities/${communityId}/me`, { cookie: outsider.cookie })).body.error.details.reason).toBe('not_member')
    expect((await api(`/api/communities/${communityId}/me`)).status).toBe(401)
  })
})
