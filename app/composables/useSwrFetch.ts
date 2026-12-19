/**
 * "Stale while revalidate" for page data. A visit shows what we already have (from the first server render, an
 * earlier visit, or a background warm-up) the moment the page opens, then fetches fresh data and swaps it in.
 * Nothing is shown that is older than `SWR_MAX_AGE`; with nothing cached it behaves like a lazy fetch (skeleton, then data).
 *
 * Use it for read-only, public-or-own data. Access decisions never go through it (see session-guard.global.ts).
 * Always call with a plain query object: the cache key is built from the url and query, and `warm()` uses the same key.
 */
export const SWR_MAX_AGE = 5 * 60_000

type Query = Record<string, string | number | boolean | null | undefined>

export function swrKey(url: string, query: Query = {}): string {
  const parts = Object.entries(query).filter(([, v]) => v !== undefined && v !== null).sort(([a], [b]) => a.localeCompare(b))
  return `swr:${url}?${parts.map(([k, v]) => `${k}=${v}`).join('&')}`
}

/**
 * `blocking: true` makes `await useSwrFetch(...)` really wait for the data when nothing is cached (for a page that needs it
 * before it can render, e.g. to answer a 404); with cached data it still returns at once. Default: lazy, never waits.
 */
export function useSwrFetch<T>(url: string, query: Query = {}, options: { blocking?: boolean } = {}) {
  const key = swrKey(url, query)
  const nuxtApp = useNuxtApp()
  const stamps = useState<Record<string, number>>('swr-stamps', () => ({}))
  const startedCached = nuxtApp.payload.data[key] !== undefined

  const result = useFetch<T>(url, {
    query,
    key,
    lazy: !options.blocking,
    // Cached data is used for the first paint of a visit; a refresh always goes to the network.
    getCachedData: (k, app, ctx) => {
      if (ctx.cause === 'refresh:manual' || ctx.cause === 'refresh:hook') return undefined
      const cached = app.payload.data[k] ?? app.static.data[k]
      if (cached === undefined) return undefined
      if (app.isHydrating) return cached // the server just rendered it
      return Date.now() - (stamps.value[k] ?? 0) < SWR_MAX_AGE ? cached : undefined
    },
    transform: (data) => {
      stamps.value[key] = Date.now()
      return data
    },
  })

  // We painted from the cache, not from the server render: confirm with the network now.
  if (import.meta.client && startedCached && !nuxtApp.isHydrating) void result.refresh()
  return result
}
