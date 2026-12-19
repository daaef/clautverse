import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

describe('Explore data for guests', () => {
  it('serves the hero banners without an account', async () => {
    const res = await api('/api/banners')
    expect(res.status).toBe(200)
    expect(res.body.items.length).toBeGreaterThan(0)
    expect(res.body.items[0]).toMatchObject({ title: expect.any(String), imageUrl: expect.stringMatching(/^https?:\/\//) })
  })

  it('hides a banner whose community was vetoed', async () => {
    const [c] = await sql`select id from community where slug = 'bisi-community'`
    await sql`update community set status = 'vetoed' where id = ${c!.id}`
    try {
      const items = (await api('/api/banners')).body.items
      expect(items.some((b: any) => b.communityId === c!.id)).toBe(false)
    }
    finally {
      await sql`update community set status = 'active' where id = ${c!.id}`
    }
  })

  it('adds cover, verified flag and subtitle to community cards', async () => {
    const popular = (await api('/api/discover')).body.sections.find((s: any) => s.key === 'popular_communities').items
    const ada = popular.find((c: any) => c.slug === 'ada-community')
    expect(ada).toMatchObject({ verified: true, subtitle: 'Housemate, Season 10 · 2025', coverUrl: expect.stringMatching(/^https?:\/\//) })
    const list = (await api('/api/communities?q=ada')).body.items
    expect(list.find((c: any) => c.slug === 'ada-community')).toMatchObject({ verified: true })
  })

  it('finds a community by its Star\'s name, not only its own name', async () => {
    const [t] = await sql`select id, name from talent where slug = 'ada'`
    await sql`update talent set name = 'Zuzu Quill' where id = ${t!.id}`
    try {
      const items = (await api('/api/communities?q=zuzu')).body.items
      expect(items.map((c: any) => c.slug)).toContain('ada-community')
      expect((await api('/api/communities?q=nobody-by-this-name')).body.items).toEqual([])
    }
    finally {
      await sql`update talent set name = ${t!.name} where id = ${t!.id}`
    }
  })

  it('opens a community by its slug, the same as by id', async () => {
    const bySlug = await api('/api/communities/slug/ada-community')
    expect(bySlug.status).toBe(200)
    const byId = await api(`/api/communities/${bySlug.body.id}`)
    expect(byId.body).toEqual(bySlug.body)
    expect(bySlug.body).toMatchObject({ name: "Ada's Kitchen", verified: true })
  })

  it('answers 404 for an unknown, malformed or vetoed slug', async () => {
    expect((await api('/api/communities/slug/nope-nope')).status).toBe(404)
    expect((await api('/api/communities/slug/Bad_Slug!')).status).toBe(404)
    expect((await api('/api/communities/slug/jabu-community')).status).toBe(404) // vetoed in the seed
  })

  it('does not let a guest join, and keeps the member-only content locked', async () => {
    const c = (await api('/api/communities/slug/ada-community')).body
    const join = await api(`/api/communities/${c.id}/join`, { method: 'POST', body: { lane: 'solo_stan' } })
    expect(join.status).toBe(401)
    const drops = (await api(`/api/communities/${c.id}/drops`)).body.items
    expect(drops.length).toBeGreaterThan(0)
    for (const d of drops.filter((d: any) => d.locked)) expect(d).toMatchObject({ body: null, media: null })
  })

  it('rate-limits an anonymous IP on public reads, but not a signed-in account', async () => {
    const ip = { 'x-forwarded-for': '203.0.113.77' }
    let limited = 0
    for (let i = 0; i < 245; i++) {
      const res = await api('/api/banners', { headers: ip })
      if (res.status === 429) limited++
    }
    expect(limited).toBeGreaterThan(0)
    expect((await api('/api/banners', { headers: { 'x-forwarded-for': '203.0.113.78' } })).status).toBe(200) // another IP is unaffected
    const s = await verifiedSession()
    expect((await api('/api/banners', { headers: ip, cookie: s.cookie })).status).toBe(200)
  })
})
