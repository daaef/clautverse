import { and, asc, eq, ilike } from 'drizzle-orm'
import { z } from 'zod'

// CAT-03: shows in a category and country ("Pick your show" in onboarding). Open to guests like the rest of the catalog.
const query = z.object({
  categoryId: z.uuid().optional(),
  countryId: z.uuid().optional(),
  q: z.string().trim().max(60).optional(),
})

export default defineEventHandler(async (event) => {
  const { categoryId, countryId, q } = readQuery(event, query)
  if (!(await optionalUser(event))) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const s = schema.show
  const rows = await useDb().select().from(s).where(and(
    eq(s.active, true),
    categoryId ? eq(s.categoryId, categoryId) : undefined,
    countryId ? eq(s.countryId, countryId) : undefined,
    q ? ilike(s.name, `%${q.replace(/[%_\\]/g, '\\$&')}%`) : undefined,
  )).orderBy(asc(s.name), asc(s.id)).limit(200)
  return list(rows.map(r => ({ id: r.id, slug: r.slug, name: r.name, network: r.network, imageUrl: r.imageUrl, categoryId: r.categoryId, countryId: r.countryId })))
})
