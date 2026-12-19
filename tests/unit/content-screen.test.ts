import { describe, expect, it } from 'vitest'
import { collapseSpelledOut, screenTextSync } from '../../server/utils/content-screen'

describe('screenTextSync', () => {
  it('lets ordinary fan talk through', () => {
    for (const t of ['Big Wiz lifestyle one day at a time 😂', 'Gigi has a way of turning feelings into songs', 'Scunthorpe is a lovely town', 'I could kill for that jollof', 'Season 10 finale was wild!!!'])
      expect(screenTextSync(t), t).toEqual({ flagged: false, reasons: [] })
  })

  it('flags offensive language, including look-alike characters', () => {
    expect(screenTextSync('this is total shit').reasons).toContain('offensive_language')
    expect(screenTextSync('this is sh1t').flagged).toBe(true)
  })

  it('flags letters spelled out with spaces or dots', () => {
    expect(screenTextSync('what the f u c k').flagged).toBe(true)
    expect(screenTextSync('what the f.u.c.k').flagged).toBe(true)
  })

  it('flags threats and self-harm phrases', () => {
    expect(screenTextSync('just kill yourself').reasons).toContain('threat_or_self_harm')
    expect(screenTextSync('go die').flagged).toBe(true)
  })
})

describe('collapseSpelledOut', () => {
  it('joins only runs of single characters', () => {
    expect(collapseSpelledOut('a b c word')).toBe('abc word')
    expect(collapseSpelledOut('I am at a party')).toBe('I am at a party')
  })
})
