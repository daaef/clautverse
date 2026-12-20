import { and, desc, eq, sql } from 'drizzle-orm'

// CPR-01: my place in this community: lane, XP earned here, tier, activity counts, badges and the latest XP entries.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event, { onboarded: true })
  const id = readIdParam(event)
  const comm = await loadVisibleCommunity(id, u)
  const db = useDb()
  const [m] = await db.select().from(schema.membership).where(and(eq(schema.membership.userId, u.id), eq(schema.membership.communityId, id))).limit(1)
  if (!m || m.status !== 'active') throw apiError('FORBIDDEN', 'Join this community to see your profile here.', { reason: 'not_member' })

  const x = schema.xpTransaction
  const mc = schema.missionCompletion
  const ms = schema.mission
  // XP earned here = mission completions in this community that paid out.
  const entries = await db.select({ amount: x.amount, createdAt: x.createdAt, title: ms.title }).from(x)
    .innerJoin(mc, sql`${mc.id}::text = ${x.sourceId}`)
    .innerJoin(ms, eq(ms.id, mc.missionId))
    .where(and(eq(x.userId, u.id), eq(x.sourceType, 'mission_completion'), eq(ms.communityId, id)))
    .orderBy(desc(x.createdAt)).limit(200)
  const xp = entries.reduce((sum, e) => sum + e.amount, 0)
  const [missions] = await db.select({ n: sql<number>`count(*)::int` }).from(mc).innerJoin(ms, eq(ms.id, mc.missionId))
    .where(and(eq(mc.userId, u.id), eq(mc.status, 'approved'), eq(ms.communityId, id)))
  const d = schema.drop
  const [posts] = await db.select({ n: sql<number>`count(*)::int` }).from(d)
    .where(and(eq(d.communityId, id), eq(d.authorId, u.id), eq(d.status, 'published')))

  const { index, tier, next, progress } = tierFor(xp)
  const lane = LANES.find(l => l.code === m.lane) ?? null
  return {
    community: { id: comm.id, slug: comm.slug, name: comm.name, imageUrl: comm.imageUrl },
    membership: membershipView(m),
    lane: lane ? { code: lane.code, name: lane.name } : null,
    xp,
    tier: { index, key: tier.key, name: tier.name, blurb: tier.blurb, next: next ? { name: next.name, minXp: next.minXp } : null, progress },
    // Everyone earned the first badge by joining; later ones by reaching their tier.
    badges: TIERS.map((t, i) => ({ key: t.key, name: t.name, earned: i <= index, earnedAt: i === 0 ? m.joinedAt.toISOString() : null })),
    activity: { posts: posts?.n ?? 0, missions: missions?.n ?? 0, xp },
    xpEntries: entries.slice(0, 50).map(e => ({ amount: e.amount, title: e.title, createdAt: e.createdAt.toISOString() })),
  }
})
