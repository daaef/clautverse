import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { fetch, setup, url } from '@nuxt/test-utils/e2e'
import { api, sql, testEnv } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

/** Signs in as a seeded demo fan (tunde is in Ada's and Chidi's communities, not Bisi's). */
async function demoCookie(username: string) {
  const res = await fetch('/api/auth/sign-in/email', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: url('/').replace(/\/$/, '') },
    body: JSON.stringify({ email: `${username}@demo.clautverse.test`, password: 'DemoPass123!' }),
  })
  expect(res.status).toBe(200)
  return res.headers.getSetCookie().map(c => c.split(';')[0]).join('; ')
}

describe('Home data', () => {
  it('says which community each feed post came from', async () => {
    const cookie = await demoCookie('tunde')
    const feed = await api('/api/feed', { cookie })
    expect(feed.status).toBe(200)
    expect(feed.body.items.length).toBeGreaterThan(0)
    for (const post of feed.body.items) expect(post.community).toMatchObject({ slug: expect.stringMatching(/-community$/), name: expect.any(String) })
  })

  it('lists live watch only from the communities the fan joined', async () => {
    const cookie = await demoCookie('tunde')
    const mine = await api('/api/watch-parties?mine=true', { cookie })
    expect(mine.status).toBe(200)
    const titles = mine.body.items.map((p: any) => p.title)
    expect(titles).toContain('Podcast recording, live') // Chidi's community: tunde is a member
    expect(titles).not.toContain('Finale rewatch') // Bisi's community: he is not
    expect(mine.body.items[0].community).toHaveProperty('coverUrl')
    const all = await api('/api/watch-parties')
    expect(all.body.items.map((p: any) => p.title)).toContain('Finale rewatch')
  })

  it('asks guests to sign in for "mine"', async () => {
    expect((await api('/api/watch-parties?mine=true')).status).toBe(401)
  })

  it('lists missions only from the communities the fan joined, with their community', async () => {
    const cookie = await demoCookie('tunde')
    const mine = await api('/api/missions?mine=true', { cookie })
    expect(mine.status).toBe(200)
    const titles = mine.body.items.map((m: any) => m.title)
    expect(titles).toContain('Cook the jollof') // Ada's community
    expect(titles).not.toContain('Recreate a look') // Bisi's community
    expect(mine.body.items[0].community).toMatchObject({ slug: expect.any(String), name: expect.any(String) })
    expect((await api('/api/missions?mine=true')).status).toBe(401)
  })
})
