// The email lives in app state: without it (refresh, direct visit) restart the flow.
// Set `pendingEmailRedirect` in definePageMeta to choose where (default: sign-up).
export default defineNuxtRouteMiddleware((to) => {
  if (!useAuthPendingEmail().value) return navigateTo(to.meta.pendingEmailRedirect ?? '/auth/sign-up')
})
