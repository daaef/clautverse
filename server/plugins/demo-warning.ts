// DEMO MODE (temporary): make it obvious in the server log that the code-reveal endpoint is live.
export default defineNitroPlugin(() => {
  if (useRuntimeConfig().public.demoMode) console.warn('[demo] DEMO MODE is ON: GET /api/demo/codes reveals verification codes. Do not use with real users.')
})
