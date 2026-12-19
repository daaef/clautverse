import { asc, eq } from 'drizzle-orm'

// EXP-01: the Explore hero carousel. Public: guests see it too. Banners pointing at a vetoed community are hidden.
export default defineEventHandler(async (event) => {
  const viewer = await optionalUser(event)
  if (!viewer) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const b = schema.banner
  const rows = await useDb().select({ b, slug: schema.community.slug, status: schema.community.status }).from(b)
    .leftJoin(schema.community, eq(schema.community.id, b.communityId))
    .where(eq(b.active, true)).orderBy(asc(b.sortOrder), asc(b.id)).limit(10)
  return list(rows.filter(r => r.status !== 'vetoed').map(r => ({
    id: r.b.id, title: r.b.title, subtitle: r.b.subtitle, imageUrl: r.b.imageUrl,
    communityId: r.b.communityId, communitySlug: r.slug,
  })))
})
