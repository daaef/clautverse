/**
 * Loads data for a page the visitor is likely to open next, so it is already there when they do (see useSwrFetch).
 * Read-only data only. Skipped on Data Saver, capped per visit, and never repeated for a key that is still fresh.
 */
const MAX_WARMS = 30

export function useWarm() {
  const nuxtApp = useNuxtApp()
  const stamps = useState<Record<string, number>>('swr-stamps', () => ({}))
  const budget = useState<number>('warm-budget', () => MAX_WARMS)

  async function warm(url: string, query: Record<string, string | number | boolean | null | undefined> = {}) {
    if (!import.meta.client || budget.value <= 0) return
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection
    if (connection?.saveData) return
    const key = swrKey(url, query)
    const age = Date.now() - (stamps.value[key] ?? 0)
    if (nuxtApp.payload.data[key] !== undefined && age < SWR_MAX_AGE / 2) return
    budget.value--
    try {
      nuxtApp.payload.data[key] = await $fetch(url, { query })
      stamps.value[key] = Date.now()
    }
    catch {
      // Warming is best effort: the page fetches for itself when it opens.
    }
  }

  /** Runs the warm-ups when the browser is idle (after first paint), so they never compete with what the visitor is doing. */
  function warmWhenIdle(jobs: (() => Promise<void> | void)[]) {
    if (!import.meta.client) return
    const run = () => { jobs.forEach(job => void job()) }
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(run, { timeout: 4000 })
    else setTimeout(run, 2000)
  }
  /** What opening a community shows first: the community, its fan posts and its watch parties. */
  function warmCommunity(c: { id: string, slug: string }) {
    void warm(`/api/communities/slug/${c.slug}`)
    void warm(`/api/communities/${c.id}/drops`, { by: 'fan', limit: 20 })
    void warm('/api/watch-parties', { communityId: c.id, status: 'upcoming', limit: 10 })
  }

  return { warm, warmWhenIdle, warmCommunity }
}
