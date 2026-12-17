/**
 * User-friendly text for Better Auth error codes. The handler in api/auth/[...all].ts swaps these in,
 * so the app (and API consumers) never see messages like "Invalid OTP" or "Validation Error".
 */
export const AUTH_MESSAGES: Record<string, string> = {
  // Sign in / sign up
  INVALID_EMAIL_OR_PASSWORD: 'That email and password don’t match. Check them and try again.',
  INVALID_PASSWORD: 'That password isn’t correct.',
  INVALID_EMAIL: 'Enter a valid email address.',
  EMAIL_NOT_VERIFIED: 'Verify your email before signing in. We can send you a new code.',
  USER_ALREADY_EXISTS: 'An account with this email already exists. Try signing in instead.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'An account with this email already exists. Try signing in instead.',
  USER_NOT_FOUND: 'We couldn’t find an account with that email.',
  PASSWORD_TOO_SHORT: `Use at least ${PASSWORD_MIN} characters.`,
  PASSWORD_TOO_LONG: `Use ${PASSWORD_MAX} characters or fewer.`,
  SESSION_EXPIRED: 'Your session expired. Sign in again to continue.',
  SESSION_NOT_FRESH: 'For your security, sign in again to continue.',
  // Verification codes (email OTP)
  INVALID_OTP: 'That code isn’t correct. Check it and try again.',
  OTP_EXPIRED: 'That code has expired. Request a new one.',
  TOO_MANY_ATTEMPTS: 'Too many incorrect attempts. Request a new code.',
  EMAIL_ALREADY_VERIFIED: 'Your email is already verified. You can sign in.',
  // Links and tokens
  INVALID_TOKEN: 'This link is invalid or has expired. Request a new one.',
  TOKEN_EXPIRED: 'This link has expired. Request a new one.',
  // Request problems
  INVALID_ORIGIN: 'This request couldn’t be verified. Reload the page and try again.',
  MISSING_OR_NULL_ORIGIN: 'This request couldn’t be verified. Reload the page and try again.',
  CROSS_SITE_NAVIGATION_LOGIN_BLOCKED: 'This request couldn’t be verified. Reload the page and try again.',
  VALIDATION_ERROR: 'Some details are missing or invalid. Check them and try again.',
  MISSING_FIELD: 'Some details are missing. Fill them in and try again.',
  BODY_MUST_BE_AN_OBJECT: 'We couldn’t read your request. Please try again.',
  FIELD_NOT_ALLOWED: 'That detail can’t be changed here.',
  // Our side
  FAILED_TO_CREATE_USER: 'We couldn’t create your account. Please try again.',
  FAILED_TO_CREATE_SESSION: 'We couldn’t sign you in. Please try again.',
  FAILED_TO_UPDATE_USER: 'We couldn’t save your changes. Please try again.',
  FAILED_TO_GET_SESSION: 'We couldn’t check your session. Please sign in again.',
  FAILED_TO_CREATE_VERIFICATION: 'We couldn’t send your code. Please try again.',
}
