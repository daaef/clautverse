import type { H3Event } from 'h3'
import { and, eq, inArray, sql } from 'drizzle-orm'

type Community = typeof schema.community.$inferSelect
type Membership = typeof schema.membership.$inferSelect
type Talent = typeof schema.talent.$inferSelect

export const ORIGINALS_CAP = 100

/** Signed-in viewer if any; never throws. */
export async function optionalUser(event: H3Event) {
  const session = await useAuth().api.getSession({ headers: event.headers }).catch(() => null)
  if (!session) return null
  const [u] = await useDb().select().from(schema.user).where(eq(schema.user.id, session.user.id)).limit(1)
  return u && u.status === 'active' ? u : null
}

export const isAdmin = (u: DbUser | null | undefined) => !!u && userRoles(u).includes(SUPER_ADMIN)

export const membershipView = (m: Membership) => ({
  id: m.id, communityId: m.communityId, status: m.status, alertsEnabled: m.alertsEnabled, lane: m.lane,
  originalPosition: m.status === 'removed' ? null : m.originalPosition,
  joinedAt: m.joinedAt.toISOString(), leftAt: m.leftAt?.toISOString() ?? null,
})

/**
 * Card shown in lists. `owner` is the community's Star (see `ownerTalents`): `verified` means a real person
 * has claimed that Star profile, and `subtitle` is its "known for" line.
 */
export const communityCard = (c: Community, viewer: Membership | null | undefined, owner: Talent | null | undefined) => ({
  id: c.id, slug: c.slug, name: c.name, imageUrl: c.imageUrl, coverUrl: c.coverUrl, talentId: c.ownerTalentId, status: c.status,
  verified: !!owner?.userId, subtitle: owner?.knownFor ?? null,
  memberCount: c.memberCount, originalsAssigned: c.originalsAssigned, createdAt: c.createdAt.toISOString(),
  viewerMembership: viewer ? membershipView(viewer) : null,
})

export const communityDetail = (c: Community, viewer: Membership | null | undefined, owner: Talent | null | undefined) => ({
  ...communityCard(c, viewer, owner), description: c.description, rules: c.rules, fanPostApproval: c.fanPostApproval, originalsCap: ORIGINALS_CAP,
})

/** `communityDetail` with the community's Star loaded (what every endpoint returning a community should use). */
export async function communityDetailView(c: Community, viewer: Membership | null | undefined) {
  const owners = await ownerTalents([c])
  // How many Originals-only posts are live: the number on the Originals tab.
  const [orig] = await useDb().select({ n: sql<number>`count(*)::int` }).from(schema.drop)
    .where(and(eq(schema.drop.communityId, c.id), eq(schema.drop.audience, 'originals_only'), liveFilter()))
  return { ...communityDetail(c, viewer, c.ownerTalentId ? owners.get(c.ownerTalentId) : null), originalsPosts: orig?.n ?? 0 }
}

/** The Stars that own these communities, by id: load once per page, then pass each one to `communityCard`. */
export async function ownerTalents(rows: { ownerTalentId: string | null }[]) {
  const ids = [...new Set(rows.map(r => r.ownerTalentId).filter((id): id is string => !!id))]
  if (!ids.length) return new Map<string, Talent>()
  const talents = await useDb().select().from(schema.talent).where(inArray(schema.talent.id, ids))
  return new Map(talents.map(t => [t.id, t]))
}

export async function viewerMemberships(userId: string | undefined, communityIds: string[]) {
  if (!userId || !communityIds.length) return new Map<string, Membership>()
  const rows = await useDb().select().from(schema.membership)
    .where(and(eq(schema.membership.userId, userId), inArray(schema.membership.communityId, communityIds)))
  return new Map(rows.map(r => [r.communityId, r]))
}

/** Vetoed communities are 404 for everyone except admins. */
export async function loadVisibleCommunity(id: string, viewer: DbUser | null, tx: DbOrTx = useDb(), lock = false) {
  const q = tx.select().from(schema.community).where(eq(schema.community.id, id)).limit(1)
  const [c] = lock ? await q.for('update') : await q
  if (!c || (c.status === 'vetoed' && !isAdmin(viewer))) throw apiError('NOT_FOUND', 'Community not found.')
  return c
}

/** A moderator the Star (or an admin) appointed in this community. */
export async function isCommunityModerator(communityId: string, userId: string, tx: DbOrTx = useDb()) {
  const [row] = await tx.select({ id: schema.communityModerator.userId }).from(schema.communityModerator)
    .where(and(eq(schema.communityModerator.communityId, communityId), eq(schema.communityModerator.userId, userId))).limit(1)
  return !!row
}

/**
 * Who may run a community day to day: review held fan posts, create missions and review completions, create watch
 * parties, see the member list. The owner Star, a super admin, or an appointed moderator. Changing settings and
 * appointing moderators stay with the owner and admins only.
 */
export async function canModerate(c: Community, user: DbUser | null | undefined, tx: DbOrTx = useDb()) {
  if (!user) return false
  if (isAdmin(user)) return true
  return (await isCommunityOwner(c, user.id, tx)) || (await isCommunityModerator(c.id, user.id, tx))
}

export async function isCommunityOwner(c: Community, userId: string, tx: DbOrTx = useDb()) {
  if (!c.ownerTalentId) return false
  const [t] = await tx.select({ userId: schema.talent.userId }).from(schema.talent).where(eq(schema.talent.id, c.ownerTalentId)).limit(1)
  return t?.userId === userId
}
