/**
 * Fan tiers inside one community, earned with the XP from its missions. Thresholds are a first proposal (the owner can
 * adjust them): Lurker is where everyone starts. `art` is the badge picture.
 */
export const TIERS = [
  { key: 'lurker', name: 'Lurker', blurb: 'Starting tier. Everyone begins here.', minXp: 0, art: '/art/badges/lurker.png' },
  { key: 'supporter', name: 'Supporter', blurb: 'You show up and back your Star.', minXp: 100, art: '/art/badges/supporter.png' },
  { key: 'soldier', name: 'Soldier', blurb: 'You are in the fandom every day.', minXp: 500, art: '/art/badges/soldier.png' },
  { key: 'general', name: 'General', blurb: 'Others look to you to lead the fandom.', minXp: 1500, art: '/art/badges/general.png' },
  { key: 'superfan', name: 'Superfan', blurb: 'The very top of the fandom.', minXp: 5000, art: '/art/badges/master.svg' },
] as const

export type TierKey = typeof TIERS[number]['key']

/** The tier for an XP total, the next one (if any), and how far along to it (0 to 1). */
export function tierFor(xp: number) {
  let index = 0
  TIERS.forEach((t, i) => { if (xp >= t.minXp) index = i })
  const next = TIERS[index + 1] ?? null
  const current = TIERS[index]!
  const progress = next ? Math.min(1, (xp - current.minXp) / (next.minXp - current.minXp)) : 1
  return { index, tier: current, next, progress }
}
