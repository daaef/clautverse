import { and, desc, eq, ilike, sql } from 'drizzle-orm'
import { z } from 'zod'

// FEED-02: public community timeline; non-entitled viewers get locked cards.
// `by` splits the timeline the way the screens do: fan posts ("Fan Posts") vs the Star's own posts. `audience` picks
// the Star's Originals-only posts for the Originals tab.
const query = z.object({
  type: z.enum(['text', 'voice', 'image']).optional(),
  by: z.enum(['fan', 'star']).optional(),
  audience: z.enum(['public', 'members', 'originals_only']).optional(),
  // Search inside the community. Only posts the viewer may read are returned (locked ones never match).
  q: z.string().trim().min(2).max(60).optional(),
  ...pageQuery,
})

export default defineEventHandler(async (event) => {
  const id = readIdParam(event)
  const { type, by, audience, q, limit, cursor } = readQuery(event, query)
  const viewer = await optionalUser(event)
  if (!viewer) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const comm = await loadVisibleCommunity(id, viewer)
  const scope = `com-drops-${id}-${type ?? 'all'}-${by ?? 'any'}-${audience ?? 'any'}-${q ?? ''}`
  const cur = readCursor<{ t: string, id: string }>(cursor, scope)
  const d = schema.drop
  const blocked = await blockedAuthorIds(viewer?.id)
  const rows = await useDb().select({ drop: d, talent: schema.talent, author: schema.user }).from(d)
    .leftJoin(schema.talent, eq(schema.talent.id, sql`${comm.ownerTalentId}::uuid`))
    .leftJoin(schema.user, eq(schema.user.id, d.authorId))
    .where(and(eq(d.communityId, id), liveFilter(), notAuthoredByBlocked(d.authorId, blocked), type ? eq(d.type, type) : undefined,
      audience ? eq(d.audience, audience) : undefined,
      q ? ilike(d.body, `%${q.replace(/[%_\\]/g, '\\$&')}%`) : undefined,
      by ? (by === 'fan' ? sql`(${isFanPost()})` : sql`not (${isFanPost()})`) : undefined,
      cur ? sql`(${d.publishAt}, ${d.id}) < (${cur.t}::timestamptz, ${cur.id}::uuid)` : undefined))
    .orderBy(desc(d.publishAt), desc(d.id)).limit(limit + 1)
  const view = await dropListViews(rows, viewer)
  const page = toPage(rows, limit, scope, r => ({ t: r.drop.publishAt!.toISOString(), id: r.drop.id }), view)
  // A search never reveals words inside posts the viewer cannot read.
  return q ? { ...page, items: page.items.filter(i => !i.locked) } : page
})
