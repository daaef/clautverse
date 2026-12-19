import { and, desc, eq } from 'drizzle-orm'
import { z } from 'zod'

// CAT-04: the seasons of one show, newest first ("Select Season" in onboarding).
const query = z.object({ showId: z.uuid() })

export default defineEventHandler(async (event) => {
  const { showId } = readQuery(event, query)
  if (!(await optionalUser(event))) await rateLimit(event, 'public-read', clientIp(event), PUBLIC_READ_LIMIT, 60)
  const db = useDb()
  const [s] = await db.select({ id: schema.show.id }).from(schema.show).where(and(eq(schema.show.id, showId), eq(schema.show.active, true)))
  if (!s) throw apiError('NOT_FOUND', 'Show not found.')
  const rows = await db.select().from(schema.season).where(eq(schema.season.showId, showId)).orderBy(desc(schema.season.number))
  return list(rows.map(r => ({ id: r.id, showId: r.showId, number: r.number, name: r.name, year: r.year })))
})
