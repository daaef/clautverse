import { and, asc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

// POST-02: the review queue: fan posts waiting for the Star or an admin, oldest first.
const query = z.object({ ...pageQuery })

export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const { limit, cursor } = readQuery(event, query)
  const comm = await loadVisibleCommunity(id, u)
  if (!isAdmin(u) && !(await isCommunityOwner(comm, u.id))) throw apiError('FORBIDDEN', 'Only the community\'s talent can review posts.')
  const scope = `post-review-${id}`
  const cur = readCursor<{ t: string, id: string }>(cursor, scope)
  const d = schema.drop
  const rows = await useDb().select({ drop: d, talent: schema.talent, author: schema.user }).from(d)
    .leftJoin(schema.talent, eq(schema.talent.id, sql`${comm.ownerTalentId}::uuid`))
    .leftJoin(schema.user, eq(schema.user.id, d.authorId))
    .where(and(eq(d.communityId, id), eq(d.status, 'pending_review'),
      cur ? sql`(${d.createdAt}, ${d.id}) > (${cur.t}::timestamptz, ${cur.id}::uuid)` : undefined))
    .orderBy(asc(d.createdAt), asc(d.id)).limit(limit + 1)
  return toPage(rows, limit, scope, r => ({ t: r.drop.createdAt.toISOString(), id: r.drop.id }), r => dropView(r.drop, r.talent, true, false, r.author))
})
