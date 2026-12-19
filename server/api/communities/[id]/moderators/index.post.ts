import { and, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

// MOD-02: the Star or an admin appoints a moderator. Moderators are fans who are active members; the Star stays the owner.
// Idempotent: appointing someone who already is one returns 200 unchanged.
const MAX_MODERATORS = 10
const body = z.object({ userId: z.string().trim().min(1).max(100) }).strict()

export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  await rateLimit(event, 'moderator-add', u.id, 30, 3600)
  const { userId } = await readJsonBody(event, body)
  const created = await useDb().transaction(async (tx) => {
    const comm = await loadVisibleCommunity(id, u, tx, true)
    if (!isAdmin(u) && !(await isCommunityOwner(comm, u.id, tx))) throw apiError('FORBIDDEN', 'Only the community\'s Star or an admin can appoint moderators.')
    if (await isCommunityOwner(comm, userId, tx)) throw apiError('VALIDATION_FAILED', 'The Star already runs this community.', { fields: { userId: 'is_owner' } })
    const m = schema.membership
    const [mine] = await tx.select({ status: m.status }).from(m).where(and(eq(m.userId, userId), eq(m.communityId, id))).limit(1)
    if (mine?.status !== 'active') throw apiError('VALIDATION_FAILED', 'Only members of this community can be moderators.', { fields: { userId: 'not_member' } })
    const cm = schema.communityModerator
    if (await isCommunityModerator(id, userId, tx)) return false
    const [count] = await tx.select({ n: sql<number>`count(*)::int` }).from(cm).where(eq(cm.communityId, id))
    if ((count?.n ?? 0) >= MAX_MODERATORS) throw apiError('INVALID_STATE', `A community can have at most ${MAX_MODERATORS} moderators.`)
    await tx.insert(cm).values({ communityId: id, userId, addedBy: u.id })
    await audit(tx, u.id, 'moderator.added', 'community', id, { userId })
    await notify(tx, userId, 'community.moderator_added', { communityId: id })
    return true
  })
  setResponseStatus(event, created ? 201 : 200)
  const [row] = await useDb().select({ user: schema.user, addedAt: schema.communityModerator.createdAt }).from(schema.communityModerator)
    .innerJoin(schema.user, eq(schema.user.id, schema.communityModerator.userId))
    .where(and(eq(schema.communityModerator.communityId, id), eq(schema.communityModerator.userId, userId))).limit(1)
  return { user: publicUser(row!.user), addedAt: row!.addedAt.toISOString() }
})
