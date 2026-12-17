import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'

// DEMO MODE (temporary): the emails "sent" to an address (newest first), e.g. the sign-up code email for
// realafe21@gmail.com. Remove before launch.
const query = z.object({
  to: z.email().trim().toLowerCase(),
  limit: z.coerce.number().int().min(1).max(20).default(5),
})

export default defineEventHandler(async (event) => {
  await requireDemo(event)
  await rateLimit(event, 'demo-emails', clientIp(event), 30, 60)
  const { to, limit } = readQuery(event, query)

  const rows = await useDb().select().from(schema.demoEmail)
    .where(eq(schema.demoEmail.to, to))
    .orderBy(desc(schema.demoEmail.createdAt))
    .limit(limit)

  return {
    demo: true,
    to,
    emails: rows.map(r => ({ subject: r.subject, text: r.body, sentAt: r.createdAt.toISOString() })),
  }
})
