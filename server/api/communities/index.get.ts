import { and, asc, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import { z } from 'zod'

// COM-01. "popular" = most members (decision 20.7). Cursors are scoped to their sort.
const query = z.object({
  q: z.string().trim().max(60).optional(),
  talentId: z.uuid().optional(),
  // Communities owned by any of these Stars (comma-separated ids): onboarding previews what a pick will unlock.
  talentIds: z.string().max(2000).transform(s => s.split(',').filter(Boolean)).pipe(z.array(z.uuid()).max(50)).optional(),
  categoryId: z.uuid().optional(),
  sort: z.enum(['popular', 'newest', 'name']).default('popular'),
  ...pageQuery,
})

export default defineEventHandler(async (event) => {
  const { q, talentId, talentIds: starIds, categoryId, sort, limit, cursor } = readQuery(event, query)
  const viewer = await optionalUser(event)
  if (!viewer) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const scope = `com-${sort}`
  const cur = readCursor<{ v: string | number, id: string }>(cursor, scope)
  const c = schema.community
  const db = useDb()
  const pattern = `%${(q ?? '').replace(/[%_\\]/g, '\\$&')}%`
  let talentIds: string[] | undefined
  if (categoryId) {
    talentIds = (await db.select({ id: schema.talent.id }).from(schema.talent).where(eq(schema.talent.categoryId, categoryId))).map(r => r.id)
    if (!talentIds.length) return { items: [], nextCursor: null }
  }
  const keyset = !cur ? undefined
    : sort === 'popular' ? sql`(${c.memberCount}, ${c.id}) < (${Number(cur.v)}, ${cur.id}::uuid)`
      : sort === 'newest' ? sql`(${c.createdAt}, ${c.id}) < (${String(cur.v)}::timestamptz, ${cur.id}::uuid)`
        : sql`(${c.name}, ${c.id}) > (${String(cur.v)}, ${cur.id}::uuid)`
  const order = sort === 'popular' ? [desc(c.memberCount), desc(c.id)] : sort === 'newest' ? [desc(c.createdAt), desc(c.id)] : [asc(c.name), asc(c.id)]
  const rows = await db.select().from(c).where(and(
    eq(c.status, 'active'),
    // A search matches the community name or its owner Star's name, so Stars can be found by name.
    q ? or(ilike(c.name, pattern), inArray(c.ownerTalentId, db.select({ id: schema.talent.id }).from(schema.talent).where(ilike(schema.talent.name, pattern)))) : undefined,
    talentId ? eq(c.ownerTalentId, talentId) : undefined,
    starIds ? (starIds.length ? inArray(c.ownerTalentId, starIds) : sql`false`) : undefined,
    talentIds ? inArray(c.ownerTalentId, talentIds) : undefined,
    keyset,
  )).orderBy(...order).limit(limit + 1)
  const mine = await viewerMemberships(viewer?.id, rows.map(r => r.id))
  const owners = await ownerTalents(rows)
  return toPage(rows, limit, scope,
    r => ({ v: sort === 'popular' ? r.memberCount : sort === 'newest' ? r.createdAt.toISOString() : r.name, id: r.id }),
    r => communityCard(r, mine.get(r.id), r.ownerTalentId ? owners.get(r.ownerTalentId) : null))
})
