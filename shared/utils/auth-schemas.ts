import * as z from 'zod'

/** Password rules: the API (Better Auth) and every password form use these. */
export const PASSWORD_MIN = 8
export const PASSWORD_MAX = 128

export const passwordField = z.string('Password is required')
  .min(PASSWORD_MIN, `Use at least ${PASSWORD_MIN} characters`)
  .max(PASSWORD_MAX)

/** Spread into a z.object(), then `.refine(passwordsMatch, passwordsMismatch)`. */
export const passwordPairShape = {
  password: passwordField,
  confirmPassword: z.string('Confirm your password'),
}

export const passwordsMatch = (d: { password: string, confirmPassword: string }) => d.password === d.confirmPassword
export const passwordsMismatch = { path: ['confirmPassword'], message: 'Password mismatch' }
