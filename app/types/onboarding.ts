/** Shapes the onboarding screens read from the public catalog API. */
export interface OnboardingCategory { id: string, slug: string, name: string, active: boolean }
export interface OnboardingCountry { id: string, code: string, name: string, showCount: number }
export interface OnboardingShow { id: string, slug: string, name: string, network: string | null, imageUrl: string | null, categoryId: string, countryId: string }
export interface OnboardingSeason { id: string, showId: string, number: number, name: string, year: number | null }
export interface OnboardingStar { id: string, slug: string, name: string, knownFor: string | null, imageUrl: string | null }
export interface OnboardingState {
  status: string
  selections: { categoryId: string | null, categoryIds: string[], notifyCategoryIds: string[], countryId: string | null, showIds: string[], seasonIds: string[], talentIds: string[] }
  nextStep: string | null
}
