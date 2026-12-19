import { asc, eq, and } from 'drizzle-orm'

// LW-02: live watches waiting for approval, oldest first. Star, moderators and admins only.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const comm = await loadVisibleCommunity(id, u)
  if (!(await canModerate(comm, u))) throw apiError('FORBIDDEN', 'Only the community\'s Star or moderators can review live watches.')
  const w = schema.watchParty
  const rows = await useDb().select({ party: w, host: schema.user }).from(w).leftJoin(schema.user, eq(schema.user.id, w.hostId))
    .where(and(eq(w.communityId, id), eq(w.status, 'pending_review'))).orderBy(asc(w.createdAt), asc(w.id)).limit(100)
  return list(rows.map(r => partyView(r.party, r.host)))
})
