import { fileURLToPath } from 'node:url'
import { afterAll, describe, expect, it } from 'vitest'
import { setup } from '@nuxt/test-utils/e2e'
import { api, sql, testEnv } from './helpers'

await setup({ rootDir: fileURLToPath(new URL('../..', import.meta.url)), server: true, browser: false, env: testEnv })
afterAll(() => sql.end())

describe('API Explorer spec (/api/_docs/openapi)', () => {
  it('serves the contract with the services derived from the route source', async () => {
    const res = await api('/api/_docs/openapi')
    expect(res.status).toBe(200)
    expect(Object.keys(res.body.paths).length).toBeGreaterThan(90)
    // Labels come from scanning the bundled route/util sources; they are empty if those are not readable.
    expect(res.body.paths['/api/me'].patch['x-services']).toEqual(expect.arrayContaining(['Zod validation']))
  })
})
