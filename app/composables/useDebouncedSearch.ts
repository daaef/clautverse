/**
 * A search box value and its settled twin. `query` follows every keystroke (bind it to the input);
 * `term` (trimmed) changes only after the typing pauses, so requests are not sent per letter.
 */
export function useDebouncedSearch(delay = 300) {
  const query = ref('')
  const term = ref('')
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(query, (value) => {
    clearTimeout(timer)
    timer = setTimeout(() => { term.value = value.trim() }, delay)
  })
  onBeforeUnmount(() => clearTimeout(timer))
  return { query, term }
}
