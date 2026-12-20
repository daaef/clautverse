import { and, desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

// BKM-03: my saved posts, most recently saved first. Posts I can no longer read come back as locked cards.
const query = z.object(pageQuery)

export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const { limit, cursor } = readQuery(event, query)
  const scope = 'me-bookmarks'
  const cur = readCursor<{ t: string, id: string }>(cursor, scope)
  const b = schema.dropBookmark
  const d = schema.drop
  const rows = await useDb().select({ drop: d, talent: schema.talent, author: schema.user, community: schema.community, savedAt: b.createdAt }).from(b)
    .innerJoin(d, eq(d.id, b.dropId))
    .innerJoin(schema.community, eq(schema.community.id, d.communityId))
    .leftJoin(schema.talent, eq(schema.talent.id, schema.community.ownerTalentId))
    .leftJoin(schema.user, eq(schema.user.id, d.authorId))
    .where(and(eq(b.userId, u.id), eq(schema.community.status, 'active'), liveFilter(),
      cur ? sql`(${b.createdAt}, ${d.id}) < (${cur.t}::timestamptz, ${cur.id}::uuid)` : undefined))
    .orderBy(desc(b.createdAt), desc(d.id)).limit(limit + 1)
  const view = await dropListViews(rows, u)
  return toPage(rows, limit, scope, r => ({ t: r.savedAt.toISOString(), id: r.drop.id }),
    r => ({ ...view(r), community: { id: r.community.id, slug: r.community.slug, name: r.community.name, imageUrl: r.community.imageUrl } }))
})
