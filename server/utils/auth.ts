import { betterAuth, getCurrentAdapter } from 'better-auth'
import { emailOTP } from 'better-auth/plugins'
import { APIError } from 'better-auth/api'
import { drizzleAdapter } from 'better-auth/adapters/drizzle'
import { eq } from 'drizzle-orm'
import type { H3Event } from 'h3'

export const RESERVED_USERNAMES = new Set(['admin', 'administrator', 'clautverse', 'support', 'help', 'api', 'root', 'system', 'moderator', 'me'])
export const DELETION_GRACE_DAYS = 30
/** How long a sign-in lasts after the last visit ("Keep me signed in"). */
export const SESSION_DAYS = 30

function createAuth() {
  const config = useRuntimeConfig()
  const db = useDb()
  return betterAuth({
    baseURL: config.betterAuthUrl,
    secret: config.betterAuthSecret,
    trustedOrigins: vercelOrigins(),
    basePath: '/api/auth',
    // A signed-in fan stays signed in while they keep visiting: 30 days from the last visit (renewed at most once a day).
    // "Keep me signed in" unticked is a browser-session cookie and a one-day login instead. Sensitive changes ask again after a day.
    session: { expiresIn: SESSION_DAYS * 86_400, updateAge: 86_400, freshAge: 86_400 },
    database: drizzleAdapter(db, { provider: 'pg', schema, transaction: true }),
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: PASSWORD_MIN,
      maxPasswordLength: PASSWORD_MAX,
      revokeSessionsOnPasswordReset: true,
      sendResetPassword: async ({ user, url }) => {
        await sendEmail({ to: user.email, subject: 'Reset your Clautverse password', text: `Reset your password: ${url}\n\nIf you didn't ask for this, ignore this email.` })
      },
    },
    // Email verification uses a 6-digit code (the plugin replaces the default link email).
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 5,
        overrideDefaultEmailVerification: true,
        sendVerificationOTP: async ({ email, otp, type }) => {
          const reset = type === 'forget-password'
          await sendEmail({
            to: email,
            subject: reset ? 'Reset your Clautverse password' : 'Your Clautverse verification code',
            text: `${reset ? 'Your Clautverse password reset code is' : 'Your Clautverse verification code is'} ${otp}. It expires in 10 minutes.\n\nIf you didn't ask for this, ignore this email.`,
          })
        },
      }),
    ],
    user: {
      additionalFields: {
        // Both are optional at sign-up and set later through PATCH /api/me (Complete Profile).
        username: { type: 'string', required: false, input: true },
        dateOfBirth: { type: 'string', required: false, input: true, returned: false },
        displayName: { type: 'string', required: false, input: true },
        roles: { type: 'string', required: false, input: false, defaultValue: 'fan' },
        status: { type: 'string', required: false, input: false, defaultValue: 'active' },
        onboardingStatus: { type: 'string', required: false, input: false, defaultValue: 'not_started' },
        deletionRequestedAt: { type: 'date', required: false, input: false, returned: false },
      },
    },
    rateLimit: { enabled: config.authRateLimitEnabled !== false, storage: 'database', window: 60, max: 30 },
    databaseHooks: {
      user: {
        create: {
          before: async (input, ctx) => {
            // Sign-up may omit both; when sent they are validated as in PATCH /api/me.
            const rawUsername = typeof input.username === 'string' ? input.username.trim().toLowerCase() : ''
            let username: string | null = null
            if (rawUsername) {
              if (!USERNAME_RE.test(rawUsername) || RESERVED_USERNAMES.has(rawUsername))
                throw new APIError('BAD_REQUEST', { code: 'VALIDATION_FAILED', message: 'Usernames are 3-30 characters: letters, numbers or underscores.' })
              // Query through Better Auth's active transaction: a separate pool connection here
              // deadlocks the pool when many sign-ups run at once.
              const adapter = ctx ? await getCurrentAdapter(ctx.context.adapter) : null
              const taken = adapter
                ? await adapter.findOne({ model: 'user', where: [{ field: 'username', value: rawUsername }] })
                : (await db.select({ id: schema.user.id }).from(schema.user).where(eq(schema.user.username, rawUsername)).limit(1))[0]
              if (taken) throw new APIError('BAD_REQUEST', { code: 'USERNAME_TAKEN', message: 'That username is taken.' })
              username = rawUsername
            }
            const dob = input.dateOfBirth
            if (dob) {
              const problem = dateOfBirthProblem(dob)
              if (problem) throw new APIError('BAD_REQUEST', problem)
            }
            return { data: { ...input, username, dateOfBirth: dob || null, roles: 'fan', status: 'active', onboardingStatus: 'not_started' } }
          },
        },
      },
      session: {
        create: {
          before: async (session, ctx) => {
            const adapter = ctx ? await getCurrentAdapter(ctx.context.adapter) : null
            const u = adapter
              ? await adapter.findOne<DbUser>({ model: 'user', where: [{ field: 'id', value: session.userId }] })
              : (await db.select().from(schema.user).where(eq(schema.user.id, session.userId)).limit(1))[0]
            if (!u) return false
            if (u.status === 'suspended') throw new APIError('FORBIDDEN', { code: 'ACCOUNT_SUSPENDED', message: 'This account is suspended.' })
            if (u.status === 'pending_deletion') {
              const cutoff = Date.now() - DELETION_GRACE_DAYS * 86_400_000
              if (!u.deletionRequestedAt || new Date(u.deletionRequestedAt).getTime() < cutoff) return false
              // Signing in during the grace period restores the account (decision 17).
              if (adapter) await adapter.update({ model: 'user', where: [{ field: 'id', value: u.id }], update: { status: 'active', deletionRequestedAt: null } })
              else await db.update(schema.user).set({ status: 'active', deletionRequestedAt: null }).where(eq(schema.user.id, u.id))
            }
          },
        },
      },
    },
  })
}

let _auth: ReturnType<typeof createAuth> | undefined
export function useAuth() {
  _auth ??= createAuth()
  return _auth
}

export type DbUser = typeof schema.user.$inferSelect

export interface RequireUserOptions { verified?: boolean, onboarded?: boolean }

/** Loads the signed-in user or throws the right envelope error (review §1.5). */
export async function requireUser(event: H3Event, opts: RequireUserOptions = {}): Promise<DbUser> {
  const { verified = true, onboarded = false } = opts
  const session = await useAuth().api.getSession({ headers: event.headers })
  if (!session) throw apiError('UNAUTHENTICATED', 'Sign in to continue.')
  const [u] = await useDb().select().from(schema.user).where(eq(schema.user.id, session.user.id)).limit(1)
  if (!u || u.status === 'pending_deletion') throw apiError('UNAUTHENTICATED', 'Sign in to continue.')
  if (u.status === 'suspended') throw apiError('ACCOUNT_SUSPENDED', 'This account is suspended.')
  if (verified && !u.emailVerified) throw apiError('EMAIL_NOT_VERIFIED', 'Confirm your email address to continue.')
  if (onboarded && (!u.username || !u.dateOfBirth)) throw apiError('PROFILE_INCOMPLETE', 'Complete your profile to continue.')
  if (onboarded && u.onboardingStatus !== 'completed') throw apiError('ONBOARDING_REQUIRED', 'Finish onboarding first.')
  event.context.user = u
  event.context.sessionExpiresAt = session.session.expiresAt
  return u
}

export function userRoles(u: DbUser): string[] {
  return u.roles.split(',').filter(Boolean)
}

export function toMe(u: DbUser) {
  return {
    id: u.id,
    username: u.username,
    profileComplete: !!u.username && !!u.dateOfBirth,
    displayName: u.displayName,
    avatarUrl: u.image,
    email: u.email,
    emailVerified: u.emailVerified,
    roles: userRoles(u),
    status: u.status,
    onboardingStatus: u.onboardingStatus,
    createdAt: u.createdAt.toISOString(),
  }
}
