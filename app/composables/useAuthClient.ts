import { createAuthClient } from 'better-auth/vue'
import { emailOTPClient } from 'better-auth/client/plugins'

let client: ReturnType<typeof createClient> | undefined

function createClient() {
  return createAuthClient({ plugins: [emailOTPClient()] })
}

/** Better Auth browser client (same-origin `/api/auth`). Call it from event handlers, not during SSR. */
export function useAuthClient() {
  client ??= createClient()
  return client
}

/** Email waiting for verification; carries the sign-up/sign-in step over to the verify step. */
export function useAuthPendingEmail() {
  return useState<string>('auth-pending-email', () => '')
}
