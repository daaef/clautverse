/** Response of GET /api/me (only the fields the auth flow reads). */
export interface ApiMe {
  id: string
  username: string | null
  profileComplete: boolean
  displayName: string | null
  email: string
  emailVerified: boolean
  onboardingStatus: 'not_started' | 'in_progress' | 'completed'
}
