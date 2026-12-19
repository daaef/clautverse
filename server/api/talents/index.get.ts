import { and, asc, eq, ilike, inArray } from 'drizzle-orm'
import { z } from 'zod'

// CAT-05 (renamed from PRD /api/stars): browse or search Stars, optionally within a category, country, show or season.
const query = z.object({
  categoryId: z.uuid().optional(),
  countryId: z.uuid().optional(),
  showId: z.uuid().optional(),
  seasonId: z.uuid().optional(),
  q: z.string().trim().max(60).optional(),
})

export default defineEventHandler(async (event) => {
  const { categoryId, countryId, showId, seasonId, q } = readQuery(event, query)
  if (!(await optionalUser(event))) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const t = schema.talent
  const db = useDb()
  // A season (or every season of a show) narrows the list to the Stars who appeared in it.
  const inSeasons = seasonId ? [seasonId] : undefined
  const showSeasons = !seasonId && showId ? db.select({ id: schema.season.id }).from(schema.season).where(eq(schema.season.showId, showId)) : undefined
  const seasonScope = inSeasons ?? showSeasons
  const rows = await db.select({ id: t.id, slug: t.slug, name: t.name, knownFor: t.knownFor, imageUrl: t.imageUrl, categoryId: t.categoryId })
    .from(t)
    .where(and(
      categoryId ? eq(t.categoryId, categoryId) : undefined,
      countryId ? eq(t.countryId, countryId) : undefined,
      seasonScope ? inArray(t.id, db.select({ id: schema.seasonTalent.talentId }).from(schema.seasonTalent).where(inArray(schema.seasonTalent.seasonId, seasonScope))) : undefined,
      q ? ilike(t.name, `%${q.replace(/[%_\\]/g, '\\$&')}%`) : undefined,
    ))
    .orderBy(asc(t.name), asc(t.id))
    .limit(200)
  return list(rows)
})
