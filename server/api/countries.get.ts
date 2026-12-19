import { and, asc, desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

// CAT-02: every country. With ?categoryId the list is ordered by how many active shows each country has in that
// category (most first, then by name) and carries `showCount`, which is how onboarding picks its "Popular" countries.
const query = z.object({ categoryId: z.uuid().optional() })

export default defineEventHandler(async (event) => {
  const { categoryId } = readQuery(event, query)
  if (!(await optionalUser(event))) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const c = schema.country
  const s = schema.show
  const showCount = sql<number>`count(${s.id})::int`
  const rows = await useDb().select({ id: c.id, code: c.code, name: c.name, showCount })
    .from(c)
    .leftJoin(s, and(eq(s.countryId, c.id), eq(s.active, true), categoryId ? eq(s.categoryId, categoryId) : undefined))
    .groupBy(c.id)
    .orderBy(...(categoryId ? [desc(showCount)] : []), asc(c.name), asc(c.id))
  return list(rows)
})
