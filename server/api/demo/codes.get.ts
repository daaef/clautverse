import { and, desc, eq, gt, inArray } from 'drizzle-orm'
import { z } from 'zod'

// DEMO MODE (temporary): returns the 6-digit codes Better Auth has issued for an email, so testers can
// finish sign-up / password reset without a working email provider. Remove before launch.
const query = z.object({ email: z.email().trim().toLowerCase() })

const TYPES = ['email-verification', 'forget-password', 'sign-in', 'change-email'] as const

export default defineEventHandler(async (event) => {
  await requireDemo(event)
  await rateLimit(event, 'demo-codes', clientIp(event), 30, 60)
  const { email } = readQuery(event, query)
  const db = useDb()

  const rows = await db.select().from(schema.verification)
    .where(and(inArray(schema.verification.identifier, TYPES.map(t => `${t}-otp-${email}`)), gt(schema.verification.expiresAt, new Date())))
    .orderBy(desc(schema.verification.createdAt))

  // Newest code per type. Stored as "<code>:<attempts used>" (plain storage, see emailOTP in utils/auth.ts).
  const codes = TYPES.flatMap((type) => {
    const row = rows.find(r => r.identifier === `${type}-otp-${email}`)
    if (!row) return []
    const idx = row.value.lastIndexOf(':')
    return [{ type, code: row.value.slice(0, idx), attemptsUsed: Number(row.value.slice(idx + 1)), expiresAt: row.expiresAt.toISOString() }]
  })

  const [user] = await db.select({ username: schema.user.username, emailVerified: schema.user.emailVerified, dateOfBirth: schema.user.dateOfBirth })
    .from(schema.user).where(eq(schema.user.email, email)).limit(1)

  return {
    demo: true,
    email,
    user: user
      ? { exists: true, emailVerified: user.emailVerified, profileComplete: !!user.username && !!user.dateOfBirth }
      : { exists: false },
    codes,
  }
})
