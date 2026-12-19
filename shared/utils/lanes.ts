/**
 * The fan lanes (the "What kind of fan?" step when joining a community). One source for the API (which codes it
 * accepts) and the screens (names, one-line pitch, picture). Figma wins over the older six-lane PRD list (owner, 2026-12-19).
 */
export const LANES = [
  { code: 'solo_stan', name: 'Solo Stan', blurb: 'Here for the person, their career, their brand.', art: '/art/lanes/solo-stan.svg' },
  { code: 'fandom_builder', name: 'Fandom Builder', blurb: 'Competitive. You want your fandom to win.', art: '/art/lanes/fandom-builder.svg' },
  { code: 'community_fan', name: 'Community Fan', blurb: 'Here for the friendships and the watch parties.', art: '/art/lanes/community-fan.svg' },
  { code: 'fact_checker', name: 'Fact Checker', blurb: 'You hate rumours. You want verified updates only.', art: '/art/lanes/fact-checker.svg' },
  { code: 'shipper', name: 'Shipper', blurb: 'You\'re here for the romance & drama.', art: '/art/lanes/shipper.svg' },
] as const

export type LaneCode = typeof LANES[number]['code']
export const LANE_CODES = LANES.map(l => l.code) as [LaneCode, ...LaneCode[]]
