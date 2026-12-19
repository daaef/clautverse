import { eq } from 'drizzle-orm'
import { z } from 'zod'

// ONB-03: finishes onboarding. Only the interest (an active category) is required; country, show, season and
// favourite Stars are optional and can be skipped (plan decision 14).
const body = z.object({
  // Either one interest (categoryId) or several (categoryIds, the first is the primary one).
  categoryId: z.uuid().optional(),
  categoryIds: z.array(z.uuid()).min(1).max(8).optional(),
  // Interests that are not open yet which the fan wants to hear about.
  notifyCategoryIds: z.array(z.uuid()).max(8).optional(),
  countryId: z.uuid().nullable().optional(),
  showIds: z.array(z.uuid()).max(5).optional(),
  seasonIds: z.array(z.uuid()).max(10).optional(),
  talentIds: z.array(z.uuid()).max(50).optional(),
}).strict().refine(b => !!b.categoryId || !!b.categoryIds?.length, { message: 'pick an interest', path: ['categoryIds'] })

export default defineEventHandler(async (event) => {
  const me = await requireUser(event)
  await rateLimit(event, 'onboarding-complete', me.id, 20, 60)
  const input = await readJsonBody(event, body)
  const sel = await validateSelections(input)
  const db = useDb()
  const now = new Date()
  const [row] = await db.transaction(async (tx) => {
    await tx.update(schema.user).set({ onboardingStatus: 'completed', updatedAt: now }).where(eq(schema.user.id, me.id))
    return tx.insert(schema.onboarding).values({ userId: me.id, ...sel, completedAt: now, updatedAt: now })
      .onConflictDoUpdate({ target: schema.onboarding.userId, set: { ...sel, completedAt: now, updatedAt: now } }).returning()
  })
  return onboardingView('completed', row)
})
