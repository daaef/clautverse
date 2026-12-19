// AUTH-06: works before email verification so the app can show "check your inbox".
export default defineEventHandler(async (event) => {
  const me = toMe(await requireUser(event, { verified: false }))
  // When this sign-in ends: the app stops trusting its cached session at that moment (see session-guard.global.ts).
  return { ...me, sessionExpiresAt: event.context.sessionExpiresAt ? new Date(event.context.sessionExpiresAt).toISOString() : null }
})
