// AUTH-01..04b: Better Auth endpoints (sign-up/email, sign-in/email, sign-out, password reset, verify-email, ...)
// Error responses get user-friendly messages (see utils/auth-messages.ts); the `code` is unchanged.
export default defineEventHandler(async (event) => {
  const res = await useAuth().handler(toWebRequest(event))
  if (res.ok || !res.headers.get('content-type')?.includes('application/json')) return res

  const body = await res.clone().json().catch(() => null) as { code?: string, message?: string } | null
  const friendly = body?.code ? AUTH_MESSAGES[body.code] : undefined
  if (!body || !friendly) return res

  const headers = new Headers(res.headers)
  headers.delete('content-length')
  return new Response(JSON.stringify({ ...body, message: friendly }), { status: res.status, statusText: res.statusText, headers })
})
