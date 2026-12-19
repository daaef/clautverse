import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, sql, testEnv, verifiedSession } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

const one = async (query: string) => (await sql.unsafe(query))[0] as Record<string, string>

async function ids() {
  const realityTv = (await one(`select id from category where slug = 'reality-tv'`)).id
  const music = (await one(`select id from category where slug = 'music'`)).id
  const us = (await one(`select id from country where code = 'US'`)).id
  const ng = (await one(`select id from country where code = 'NG'`)).id
  const nl = (await one(`select id from country where code = 'NL'`)).id
  const sunset = (await one(`select id from show where slug = 'sunset-villa'`)).id
  const houseOfEight = (await one(`select id from show where slug = 'house-of-eight'`)).id
  return { realityTv, music, us, ng, nl, sunset, houseOfEight }
}

describe('Onboarding catalog: countries, shows, seasons, Stars', () => {
  it('lists the most popular countries first for a category, with how many shows each has', async () => {
    const { realityTv } = await ids()
    const res = await api(`/api/countries?categoryId=${realityTv}`)
    expect(res.status).toBe(200)
    const [first, second] = res.body.items
    expect(first).toMatchObject({ code: 'US', showCount: 6 })
    expect(second).toMatchObject({ code: 'NG', showCount: 2 })
    expect(res.body.items.find((c: any) => c.code === 'NL')).toMatchObject({ showCount: 0 })
  })

  it('lists shows by country, with a network and an image', async () => {
    const { realityTv, us, nl } = await ids()
    const usShows = (await api(`/api/shows?categoryId=${realityTv}&countryId=${us}`)).body.items
    expect(usShows.map((s: any) => s.slug)).toContain('sunset-villa')
    expect(usShows.every((s: any) => s.countryId === us)).toBe(true)
    expect(usShows[0]).toMatchObject({ network: expect.any(String), imageUrl: expect.stringMatching(/^https?:\/\//) })
    expect((await api(`/api/shows?countryId=${nl}`)).body.items).toEqual([])
    const found = (await api(`/api/shows?q=rivals`)).body.items
    expect(found.map((s: any) => s.slug)).toEqual(['tower-rivals'])
  })

  it('lists the seasons of a show, newest first', async () => {
    const { sunset } = await ids()
    const res = await api(`/api/seasons?showId=${sunset}`)
    expect(res.status).toBe(200)
    expect(res.body.items.map((s: any) => s.number)).toEqual([7, 6, 5, 4, 3, 2, 1])
    expect(res.body.items[0]).toMatchObject({ name: 'Season 7', year: 2025 })
    expect((await api('/api/seasons?showId=00000000-0000-4000-8000-000000000000')).status).toBe(404)
    expect((await api('/api/seasons')).status).toBe(400)
  })

  it('narrows Stars to a season or a show', async () => {
    const { sunset, houseOfEight } = await ids()
    const season = (await one(`select se.id from season se where se.show_id = '${sunset}' and se.number = 7`)).id
    const bySeason = (await api(`/api/talents?seasonId=${season}`)).body.items
    expect(bySeason).toHaveLength(8)
    const byShow = (await api(`/api/talents?showId=${houseOfEight}`)).body.items
    expect(byShow.map((t: any) => t.slug).sort()).toEqual(['ada', 'ada-s7', 'bisi', 'chidi'])
    const season6 = (await one(`select se.id from season se where se.show_id = '${sunset}' and se.number = 6`)).id
    expect((await api(`/api/talents?seasonId=${season6}`)).body.items).toEqual([])
  })
})

describe('Several interests and what Stars unlock', () => {
  it('keeps every interest picked; the first is the primary that the later steps follow', async () => {
    const { realityTv } = await ids()
    const slug = `zz-temp-${Date.now()}`
    const [temp] = await sql`insert into category (slug, name, active, sort_order) values (${slug}, 'Temp', true, 99) returning id`
    const { cookie } = await verifiedSession()
    try {
      const done = await api('/api/onboarding/complete', { method: 'POST', cookie, body: { categoryIds: [realityTv, temp!.id] } })
      expect(done.status).toBe(200)
      expect(done.body.selections).toMatchObject({ categoryId: realityTv, categoryIds: [realityTv, temp!.id] })
      // Tapping an interest again removes it: the list shrinks, and an empty list is refused once onboarding is done.
      const less = await api('/api/onboarding', { method: 'PUT', cookie, body: { categoryIds: [realityTv] } })
      expect(less.body.selections.categoryIds).toEqual([realityTv])
      expect((await api('/api/onboarding', { method: 'PUT', cookie, body: { categoryIds: [] } })).status).toBe(400)
    }
    finally {
      await sql`update onboarding set category_id = ${realityTv}, category_ids = array[${realityTv}]::uuid[] where category_id = ${temp!.id}`
      await sql`delete from category where id = ${temp!.id}`
    }
  })

  it('refuses an interest that is not open yet, and still takes the older single categoryId', async () => {
    const { realityTv, music } = await ids()
    const { cookie } = await verifiedSession()
    const bad = await api('/api/onboarding/complete', { method: 'POST', cookie, body: { categoryIds: [realityTv, music] } })
    expect(bad.status).toBe(400)
    expect(bad.body.error.details.fields['categoryIds[1]']).toBe('inactive')
    expect((await api('/api/onboarding/complete', { method: 'POST', cookie, body: { categoryId: realityTv } })).status).toBe(200)
  })

  it('remembers interests that are not open yet ("notify me"), and refuses open or unknown ones', async () => {
    const { realityTv, music } = await ids()
    const { cookie } = await verifiedSession()
    const done = await api('/api/onboarding/complete', { method: 'POST', cookie, body: { categoryIds: [realityTv], notifyCategoryIds: [music] } })
    expect(done.status).toBe(200)
    expect(done.body.selections).toMatchObject({ categoryIds: [realityTv], notifyCategoryIds: [music] })
    expect((await api('/api/onboarding', { cookie })).body.selections.notifyCategoryIds).toEqual([music])
    const open = await api('/api/onboarding', { method: 'PUT', cookie, body: { notifyCategoryIds: [realityTv] } })
    expect(open.body.error.details.fields['notifyCategoryIds[0]']).toBe('already_open')
    const unknown = await api('/api/onboarding', { method: 'PUT', cookie, body: { notifyCategoryIds: ['00000000-0000-4000-8000-000000000000'] } })
    expect(unknown.body.error.details.fields['notifyCategoryIds[0]']).toBe('unknown')
  })

  it('shows the communities a set of Stars would unlock', async () => {
    const stars = (await sql`select id from talent where slug in ('ada', 'bisi', 'jabu')`).map(r => r.id as string)
    const res = await api(`/api/communities?talentIds=${stars.join(',')}`)
    expect(res.status).toBe(200)
    expect(res.body.items.map((c: any) => c.slug).sort()).toEqual(['ada-community', 'bisi-community']) // jabu has no community
    expect((await api('/api/communities?talentIds=not-a-uuid')).status).toBe(400)
    expect((await api('/api/communities?talentIds=')).body.items).toEqual([]) // no Stars, so nothing unlocked
  })
})

describe('Finishing onboarding', () => {
  it('finishes with only an interest: every other step can be skipped', async () => {
    const { realityTv } = await ids()
    const { cookie } = await verifiedSession()
    const done = await api('/api/onboarding/complete', { method: 'POST', cookie, body: { categoryId: realityTv } })
    expect(done.status).toBe(200)
    expect(done.body).toMatchObject({ status: 'completed', nextStep: null, selections: { categoryId: realityTv, countryId: null, showIds: [], seasonIds: [], talentIds: [] } })
    expect((await api('/api/me', { cookie })).body.onboardingStatus).toBe('completed')
  })

  it('saves each step as the fan goes and resumes', async () => {
    const { realityTv, us, sunset } = await ids()
    const season = (await one(`select id from season where show_id = '${sunset}' and number = 7`)).id
    const { cookie } = await verifiedSession()
    await api('/api/onboarding', { method: 'PUT', cookie, body: { categoryId: realityTv } })
    await api('/api/onboarding', { method: 'PUT', cookie, body: { countryId: us } })
    await api('/api/onboarding', { method: 'PUT', cookie, body: { showIds: [sunset] } })
    const saved = await api('/api/onboarding', { method: 'PUT', cookie, body: { seasonIds: [season] } })
    expect(saved.body.selections).toMatchObject({ categoryId: realityTv, countryId: us, showIds: [sunset], seasonIds: [season] })
    const resumed = await api('/api/onboarding', { cookie })
    expect(resumed.body).toMatchObject({ status: 'in_progress', nextStep: 'country' })
    expect(resumed.body.selections.seasonIds).toEqual([season])
  })

  it('completes with country, show, season and Faves', async () => {
    const { realityTv, us, sunset } = await ids()
    const season = (await one(`select id from season where show_id = '${sunset}' and number = 7`)).id
    const stars = (await api(`/api/talents?seasonId=${season}`)).body.items.slice(0, 2).map((t: any) => t.id)
    const { cookie } = await verifiedSession()
    const done = await api('/api/onboarding/complete', { method: 'POST', cookie, body: { categoryId: realityTv, countryId: us, showIds: [sunset], seasonIds: [season], talentIds: stars } })
    expect(done.status).toBe(200)
    expect(done.body.selections).toMatchObject({ countryId: us, showIds: [sunset], seasonIds: [season], talentIds: stars })
  })

  it('rejects picks that do not fit together', async () => {
    const { realityTv, music, us, ng, sunset, houseOfEight } = await ids()
    const { cookie } = await verifiedSession()
    const post = (body: object) => api('/api/onboarding/complete', { method: 'POST', cookie, body })
    expect((await post({ talentIds: [] })).status).toBe(400) // no interest
    const inactive = await post({ categoryId: music })
    expect(inactive.body.error.details.fields.categoryId).toBe('inactive')
    const wrongCountry = await post({ categoryId: realityTv, countryId: ng, showIds: [sunset] })
    expect(wrongCountry.body.error.details.fields['showIds[0]']).toBe('not_in_country')
    const heSeason = (await one(`select id from season where show_id = '${houseOfEight}' and number = 10`)).id
    const wrongShow = await post({ categoryId: realityTv, countryId: us, showIds: [sunset], seasonIds: [heSeason] })
    expect(wrongShow.body.error.details.fields['seasonIds[0]']).toBe('not_in_selected_shows')
    const unknownStar = await post({ categoryId: realityTv, talentIds: ['00000000-0000-4000-8000-000000000000'] })
    expect(unknownStar.body.error.details.fields['talentIds[0]']).toBe('unknown')
    expect((await post({ categoryId: realityTv, bogus: 1 })).status).toBe(400)
  })
})
