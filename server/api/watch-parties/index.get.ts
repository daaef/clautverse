import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm'
import { z } from 'zod'

// WP-01: upcoming (scheduled|live) soonest first; past (ended|cancelled) newest first.
// `mine` limits the list to communities the signed-in fan has joined (the Live Watch tab on Home).
const query = z.object({ status: z.enum(['upcoming', 'past']).default('upcoming'), communityId: z.uuid().optional(), mine: z.stringbool().optional(), ...pageQuery })

export default defineEventHandler(async (event) => {
  const viewer = await optionalUser(event)
  if (!viewer) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const { status, communityId, mine, limit, cursor } = readQuery(event, query)
  if (mine && !viewer) throw apiError('UNAUTHENTICATED', 'Sign in to see your communities.')
  if (communityId) await loadVisibleCommunity(communityId, viewer)
  const scope = `parties-${status}-${communityId ?? 'all'}-${mine ? 'mine' : 'any'}`
  const cur = readCursor<{ t: string, id: string }>(cursor, scope)
  const w = schema.watchParty
  const up = status === 'upcoming'
  const after = cur ? (up ? sql`(${w.startsAt}, ${w.id}) > (${cur.t}::timestamptz, ${cur.id}::uuid)` : sql`(${w.startsAt}, ${w.id}) < (${cur.t}::timestamptz, ${cur.id}::uuid)`) : undefined
  const db = useDb()
  const rows = await db.select({ party: w, host: schema.user, community: schema.community }).from(w)
    .innerJoin(schema.community, eq(schema.community.id, w.communityId))
    .leftJoin(schema.user, eq(schema.user.id, w.hostId))
    .where(and(eq(schema.community.status, 'active'), communityId ? eq(w.communityId, communityId) : undefined,
      mine ? inArray(w.communityId, db.select({ id: schema.membership.communityId }).from(schema.membership).where(and(eq(schema.membership.userId, viewer!.id), eq(schema.membership.status, 'active')))) : undefined,
      inArray(w.status, up ? ['scheduled', 'live'] : ['ended', 'cancelled']), after))
    .orderBy(...(up ? [asc(w.startsAt), asc(w.id)] : [desc(w.startsAt), desc(w.id)])).limit(limit + 1)
  const going = await viewerRsvps(viewer?.id, rows.map(r => r.party.id))
  return toPage(rows, limit, scope, r => ({ t: r.party.startsAt.toISOString(), id: r.party.id }), r => ({
    ...partyView(r.party, r.host, going.has(r.party.id)),
    community: { id: r.community.id, slug: r.community.slug, name: r.community.name, imageUrl: r.community.imageUrl, coverUrl: r.community.coverUrl },
  }))
})
