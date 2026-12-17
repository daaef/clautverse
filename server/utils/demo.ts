import type { H3Event } from 'h3'

// DEMO MODE (temporary): remove with server/api/demo/, server/plugins/demo-warning.ts and app/components/DemoBadge.vue
// once the client approves and a real email provider is live. See "Demo mode" in CLAUDE.md.

/**
 * Demo routes answer 404 unless NUXT_PUBLIC_DEMO_MODE=true (a 404 keeps them invisible when off), and then
 * only for a signed-in admin: sign in as an admin in the API Explorer (/docs), then call them from there.
 */
export async function requireDemo(event: H3Event) {
  if (!useRuntimeConfig(event).public.demoMode) throw apiError('NOT_FOUND', 'Not found.')
  await requireAdmin(event)
}
