import { eq } from 'drizzle-orm'

// LW-04: the Star, a moderator or an admin rejects a live watch that is waiting for review.
// It stays hidden and the author is told, without a reason.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const party = await useDb().transaction(async (tx) => {
    const r = await loadParty(id, u, tx, true)
    if (!(await canModerate(r.community, u, tx))) throw apiError('FORBIDDEN', 'Only the community\'s Star or moderators can review live watches.')
    if (r.party.status !== 'pending_review') throw apiError('INVALID_STATE', 'This live watch is not waiting for review.', { currentStatus: r.party.status })
    const [p] = await tx.update(schema.watchParty).set({ status: 'rejected', reviewedBy: u.id, reviewedAt: new Date() }).where(eq(schema.watchParty.id, id)).returning()
    await audit(tx, u.id, 'watch_party.rejected', 'watch_party', id)
    if (r.party.hostId) await notify(tx, r.party.hostId, 'watch_party.rejected', { partyId: id, communityId: r.party.communityId })
    return { p: p!, host: r.host }
  })
  return partyView(party.p, party.host)
})
