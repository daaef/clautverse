import type { Page } from '~/types/explore'

/**
 * A list that loads its first page lazily (skeleton, then data) and more pages on demand. Changing `params` (a search
 * term, a filter) starts again from the top. Used by Discover's See All, the Home feed and the tabs next to it.
 */
export function usePagedFetch<T>(url: string, params: Ref<Record<string, unknown>>, key: string) {
  const { data, status, error, refresh } = useFetch<Page<T>>(url, { query: params, lazy: true, key })
  const more = ref<T[]>([]) as Ref<T[]>
  const cursor = ref<string | null>(null)
  const loadingMore = ref(false)
  const notify = useNotify()

  watch(data, (page) => {
    more.value = []
    cursor.value = page?.nextCursor ?? null
  }, { immediate: true })
  const items = computed<T[]>(() => [...(data.value?.items ?? []), ...more.value])

  async function loadMore() {
    if (!cursor.value || loadingMore.value) return
    loadingMore.value = true
    try {
      const page = await $fetch<Page<T>>(url, { query: { ...params.value, cursor: cursor.value } })
      more.value.push(...page.items)
      cursor.value = page.nextCursor
    }
    catch (e) {
      notify.error('Could not load more', e)
    }
    finally {
      loadingMore.value = false
    }
  }

  return { data, items, status, error, refresh, cursor, loadMore, loadingMore }
}
