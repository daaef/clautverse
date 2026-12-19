import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { z } from 'zod'

// NOT-01: own notifications only, newest first.
const query = z.object({ unreadOnly: z.enum(['true', 'false']).optional(), ...pageQuery })

export default defineEventHandler(async (event) => {
  const u = await requireUser(event)
  const { unreadOnly, limit, cursor } = readQuery(event, query)
  const scope = `notifications-${unreadOnly ?? 'false'}`
  const cur = readCursor<{ t: string, id: string }>(cursor, scope)
  const n = schema.notification
  const rows = await useDb().select().from(n).where(and(eq(n.userId, u.id), unreadOnly === 'true' ? isNull(n.readAt) : undefined,
    cur ? sql`(${n.createdAt}, ${n.id}) < (${cur.t}::timestamptz, ${cur.id}::uuid)` : undefined))
    .orderBy(desc(n.createdAt), desc(n.id)).limit(limit + 1)
  // Tell each notification which community it is about (name and address), so the screen can link to it.
  const ids = [...new Set(rows.map(r => r.data.communityId).filter((v): v is string => typeof v === 'string'))]
  const comms = ids.length
    ? new Map((await useDb().select({ id: schema.community.id, slug: schema.community.slug, name: schema.community.name }).from(schema.community).where(inArray(schema.community.id, ids))).map(c => [c.id, c]))
    : new Map<string, { id: string, slug: string, name: string }>()
  return toPage(rows, limit, scope, r => ({ t: r.createdAt.toISOString(), id: r.id }),
    r => ({ ...notificationView(r), community: typeof r.data.communityId === 'string' ? comms.get(r.data.communityId) ?? null : null }))
})
