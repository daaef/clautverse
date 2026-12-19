import { describe, expect, it } from 'vitest'
import { formatCount, timeAgo } from '../../shared/utils/format'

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
