import { describe, expect, it } from 'vitest'
import { formatCount, greetingName, timeAgo } from '../../shared/utils/format'
import { tierFor } from '../../shared/utils/tiers'

const now = Date.parse('2026-12-19T12:00:00Z')
const ago = (ms: number) => new Date(now - ms).toISOString()

describe('timeAgo', () => {
  it('uses the smallest sensible unit', () => {
    expect(timeAgo(ago(20_000), now)).toBe('now')
    expect(timeAgo(ago(5 * 60_000), now)).toBe('5m ago')
    expect(timeAgo(ago(4 * 3_600_000), now)).toBe('4h ago')
    expect(timeAgo(ago(3 * 86_400_000), now)).toBe('3d ago')
  })
  it('falls back to a date after a week, and to nothing without one', () => {
    expect(timeAgo(ago(10 * 86_400_000), now)).toMatch(/Dec/)
    expect(timeAgo(null, now)).toBe('')
  })
  it('never shows the future as negative', () => {
    expect(timeAgo(new Date(now + 60_000).toISOString(), now)).toBe('now')
  })
})

describe('formatCount', () => {
  it('abbreviates large numbers', () => {
    expect(formatCount(950)).toBe('950')
    expect(formatCount(12_400)).toBe('12.4K')
    expect(formatCount(19_000_000)).toBe('19M')
  })
})

describe('greetingName', () => {
  it('uses the first word of the display name', () => {
    expect(greetingName({ displayName: 'Yemi Adeyemi', username: 'yemi' })).toBe('Yemi')
    expect(greetingName({ displayName: '  Ada  ', username: 'ada' })).toBe('Ada')
  })

  it('falls back to the @username, then to nothing, and never uses more than 20 characters of a name', () => {
    expect(greetingName({ displayName: null, username: 'yemi' })).toBe('@yemi')
    expect(greetingName({ displayName: '   ', username: 'yemi' })).toBe('@yemi')
    expect(greetingName({ displayName: null, username: null })).toBe('')
    expect(greetingName(null)).toBe('')
    expect(greetingName({ displayName: 'A'.repeat(40) })).toBe('A'.repeat(20))
  })
})

describe('tierFor', () => {
  it('starts everyone as a Lurker and moves up at each threshold', () => {
    expect(tierFor(0).tier.key).toBe('lurker')
    expect(tierFor(99).tier.key).toBe('lurker')
    expect(tierFor(100).tier.key).toBe('supporter')
    expect(tierFor(1500).tier.key).toBe('general')
    expect(tierFor(99_999).tier.key).toBe('superfan')
  })

  it('reports the next tier and the progress towards it', () => {
    const t = tierFor(50)
    expect(t.next?.name).toBe('Supporter')
    expect(t.progress).toBeCloseTo(0.5)
    expect(tierFor(5000)).toMatchObject({ next: null, progress: 1 })
  })
})
