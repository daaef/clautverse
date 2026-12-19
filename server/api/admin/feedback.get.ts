import { desc, eq, sql } from 'drizzle-orm'
import { z } from 'zod'

// FBK-02: feedback sent from the app, newest first. Super admins only.
const query = z.object(pageQuery)

export default defineEventHandler(async (event) => {
  await requireAdmin(event)
  const { limit, cursor } = readQuery(event, query)
  const scope = 'admin-feedback'
  const cur = readCursor<{ t: string, id: string }>(cursor, scope)
  const f = schema.feedback
  const rows = await useDb().select({ f, user: schema.user }).from(f).leftJoin(schema.user, eq(schema.user.id, f.userId))
    .where(cur ? sql`(${f.createdAt}, ${f.id}) < (${cur.t}::timestamptz, ${cur.id}::uuid)` : undefined)
    .orderBy(desc(f.createdAt), desc(f.id)).limit(limit + 1)
  return toPage(rows, limit, scope, r => ({ t: r.f.createdAt.toISOString(), id: r.f.id }),
    r => ({ id: r.f.id, kind: r.f.kind, message: r.f.message, createdAt: r.f.createdAt.toISOString(), user: r.user ? publicUser(r.user) : null }))
})
