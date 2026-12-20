import { eq } from 'drizzle-orm'

// LW-03: the Star, a moderator or an admin approves a live watch that is waiting for review.
// It goes live (or is scheduled for its start time) and the members are told.
export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const id = readIdParam(event)
  const party = await useDb().transaction(async (tx) => {
    const r = await loadParty(id, u, tx, true)
    if (!(await canModerate(r.community, u, tx))) throw apiError('FORBIDDEN', 'Only the community\'s Star or moderators can review live watches.')
    if (r.party.status !== 'pending_review') throw apiError('INVALID_STATE', 'This live watch is not waiting for review.', { currentStatus: r.party.status })
    const now = new Date()
    const status = r.party.startsAt <= now ? 'live' : 'scheduled'
    const [p] = await tx.update(schema.watchParty).set({ status, reviewedBy: u.id, reviewedAt: now }).where(eq(schema.watchParty.id, id)).returning()
    await audit(tx, u.id, 'watch_party.approved', 'watch_party', id)
    if (r.party.hostId) await notify(tx, r.party.hostId, 'watch_party.approved', { partyId: id, communityId: r.party.communityId })
    await notifyPartyPublished(tx, p!, r.party.hostId)
    return { p: p!, host: r.host }
  })
  return partyView(party.p, party.host)
})
