import { describe, expect, it } from 'vitest'
import { vercelOrigins } from '../../server/utils/vercel-origins'

describe('vercelOrigins', () => {
  it('trusts the deployment, branch and production addresses Vercel provides', () => {
    expect(vercelOrigins({
      VERCEL_URL: 'clautverse-abc123.vercel.app',
      VERCEL_BRANCH_URL: 'clautverse-git-feature.vercel.app',
      VERCEL_PROJECT_PRODUCTION_URL: 'clautverse.vercel.app',
    })).toEqual([
      'https://clautverse-abc123.vercel.app',
      'https://clautverse-git-feature.vercel.app',
      'https://clautverse.vercel.app',
    ])
  })

  it('trusts nothing extra off Vercel (local dev, tests)', () => {
    expect(vercelOrigins({})).toEqual([])
    expect(vercelOrigins({ VERCEL_URL: '' })).toEqual([])
  })
})
