import { eq } from 'drizzle-orm'

export async function loadOnboarding(userId: string) {
  const [row] = await useDb().select().from(schema.onboarding).where(eq(schema.onboarding.userId, userId))
  return row
}

export function onboardingView(status: string, row?: typeof schema.onboarding.$inferSelect) {
  const selections = {
    categoryId: row?.categoryId ?? null,
    categoryIds: row?.categoryIds?.length ? row.categoryIds : row?.categoryId ? [row.categoryId] : [],
    notifyCategoryIds: row?.notifyCategoryIds ?? [],
    countryId: row?.countryId ?? null,
    showIds: row?.showIds ?? [],
    seasonIds: row?.seasonIds ?? [],
    talentIds: row?.talentIds ?? [],
  }
  // Only the category (interest) is required. The rest can be skipped, so after it the client may finish at any time.
  const nextStep = status === 'completed' ? null
    : !selections.categoryId ? 'category'
    : 'country'
  return { status, selections, nextStep, completedAt: row?.completedAt?.toISOString() ?? null }
}
