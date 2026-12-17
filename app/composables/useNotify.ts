export interface ParsedError {
  code?: string
  message: string
  /** Per-field messages from the API (`error.details.fields`). */
  fields?: Record<string, string>
}

interface ApiEnvelope { error?: { code?: string, message?: string, details?: { fields?: Record<string, string> } } }

/**
 * Turns any failure into a user-facing message: our API envelope (`{ error: { code, message } }`),
 * a Better Auth client error (`{ code, message }`), or a fallback. Never exposes raw fetch errors.
 */
export function parseApiError(e: unknown, fallback = 'Something went wrong. Please try again.'): ParsedError {
  const err = e as { data?: ApiEnvelope, message?: unknown, code?: unknown } | null | undefined
  const envelope = err?.data?.error
  if (envelope?.message) return { code: envelope.code, message: envelope.message, fields: envelope.details?.fields }
  // Better Auth client errors are plain objects; fetch/runtime errors (Error) are technical, so use the fallback.
  if (err && !(err instanceof Error) && typeof err.message === 'string' && err.message) {
    return { code: typeof err.code === 'string' ? err.code : undefined, message: err.message }
  }
  return { message: fallback }
}

/** Success / error / info toasts with one look and friendly error text. */
export function useNotify() {
  const toast = useToast()
  return {
    success: (title: string, description?: string) => toast.add({ title, description, color: 'success', icon: 'i-lucide-circle-check' }),
    info: (title: string, description?: string) => toast.add({ title, description, color: 'info', icon: 'i-lucide-info' }),
    error: (title: string, error?: unknown, fallback?: string) =>
      toast.add({ title, description: parseApiError(error, fallback).message, color: 'error', icon: 'i-lucide-circle-alert' }),
  }
}
