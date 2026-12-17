/**
 * Better Auth only accepts requests whose Origin is trusted, and by default that is just NUXT_BETTER_AUTH_URL.
 * A Vercel project has several addresses (production domain, per-branch and per-deployment previews), so
 * also trust this project's own addresses from Vercel's system variables. Nothing else is trusted.
 */
export function vercelOrigins(env: Record<string, string | undefined> = process.env): string[] {
  return [env.VERCEL_URL, env.VERCEL_BRANCH_URL, env.VERCEL_PROJECT_PRODUCTION_URL]
    .filter((host): host is string => !!host)
    .map(host => `https://${host}`)
}
