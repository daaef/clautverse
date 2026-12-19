import { eq } from 'drizzle-orm'
import { z } from 'zod'

// COM-02b: the same payload as COM-02, looked up by the public slug so community URLs are readable.
const params = z.object({ slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/) })

export default defineEventHandler(async (event) => {
  const parsed = params.safeParse(getRouterParams(event))
  if (!parsed.success) throw apiError('NOT_FOUND', 'Community not found.')
  const viewer = await optionalUser(event)
  if (!viewer) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const [row] = await useDb().select({ id: schema.community.id }).from(schema.community).where(eq(schema.community.slug, parsed.data.slug)).limit(1)
  if (!row) throw apiError('NOT_FOUND', 'Community not found.')
  const c = await loadVisibleCommunity(row.id, viewer)
  const mine = await viewerMemberships(viewer?.id, [c.id])
  return communityDetailView(c, mine.get(c.id))
})
