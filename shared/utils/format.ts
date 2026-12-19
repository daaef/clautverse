/** "now", "5m ago", "4h ago", "3d ago", then a short date. `now` is injectable for tests. */
export function timeAgo(iso: string | null | undefined, now = Date.now()): string {
  if (!iso) return ''
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (seconds < 60) return 'now'
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes}m ago`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return new Date(iso).toLocaleDateString('en', { month: 'short', day: 'numeric' })
}

/** 950 → "950", 12_400 → "12.4K", 19_000_000 → "19M". */
export function formatCount(n: number): string {
  return new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
}

/**
 * What to call someone in a greeting: the first word of their display name (cut at 20 characters), else their
 * `@username`, else nothing. Never an email address.
 */
export function greetingName(me: { displayName?: string | null, username?: string | null } | null | undefined): string {
  const first = me?.displayName?.trim().split(/\s+/)[0]?.slice(0, 20)
  if (first) return first
  return me?.username ? `@${me.username}` : ''
}
