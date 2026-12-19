import { and, eq, gte, sql } from 'drizzle-orm'
import { z } from 'zod'

// LW-01: add a live watch to a community: an external link (we never host the stream) to a match or a show.
// The Star, moderators and admins publish at once; a member's goes to "pending_review" until one of them approves it.
// Starting now (no `startsAt`) makes it live as soon as it is published.
const body = z.object({
  title: z.string().trim().min(1).max(120),
  link: z.url({ protocol: /^https$/ }).max(500),
  description: z.string().trim().max(500).optional(),
  startsAt: z.iso.datetime({ offset: true }).optional(),
  timeZone: z.string().max(64).refine(isIanaTimeZone, 'Use an IANA time zone such as Africa/Lagos.').default('UTC'),
}).strict()

export default defineEventHandler(async (event) => {
  const u = await requireUser(event, { onboarded: true })
  const id = readIdParam(event)
  const input = await readJsonBody(event, body)
  await rateLimit(event, 'live-watch', u.id, 3, 86_400)
  const startsAt = input.startsAt ? new Date(input.startsAt) : new Date()
  if (input.startsAt) assertPartyTimes(startsAt, null, true)
  const created = await useDb().transaction(async (tx) => {
    const comm = await loadVisibleCommunity(id, u, tx)
    const staff = await canModerate(comm, u, tx)
    if (!staff) {
      const [mine] = await tx.select({ status: schema.membership.status }).from(schema.membership)
        .where(and(eq(schema.membership.userId, u.id), eq(schema.membership.communityId, id))).limit(1)
      if (mine?.status !== 'active') throw apiError('FORBIDDEN', 'Join this community to add a live watch.', { reason: 'not_member' })
    }
    // Members: at most two of theirs waiting at a time, so the review queue cannot be flooded.
    if (!staff) {
      const [waiting] = await tx.select({ n: sql<number>`count(*)::int` }).from(schema.watchParty)
        .where(and(eq(schema.watchParty.hostId, u.id), eq(schema.watchParty.communityId, id), eq(schema.watchParty.status, 'pending_review'), gte(schema.watchParty.createdAt, new Date(Date.now() - 7 * 86_400_000))))
      if ((waiting?.n ?? 0) >= 2) throw apiError('INVALID_STATE', 'You already have live watches waiting for review here.')
    }
    const startsNow = !input.startsAt
    const status = staff ? (startsNow ? 'live' : 'scheduled') : 'pending_review'
    const [row] = await tx.insert(schema.watchParty).values({
      communityId: id, hostId: u.id, title: input.title, description: input.description ?? null,
      startsAt, endsAt: null, timeZone: input.timeZone, link: input.link, status,
    }).returning()
    if (staff) await notifyPartyPublished(tx, row!, u.id)
    else await notifyReviewersOfParty(tx, comm, row!)
    return row!
  })
  setResponseStatus(event, 201)
  return partyView(created, u)
})
