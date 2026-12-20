/**
 * "Go first, load after": move to the next page at once and do the work (a save, a join) while it opens. When the work
 * succeeds the page fills in; when it fails the shared problem pop-up explains and takes the person back to `backTo`.
 *
 *   run({ to: '/communities/x', backTo: '/communities/x/join', task: () => $fetch(...), onDone: () => ... })
 *
 * Use it only when the answer is expected to be yes and a no is rare (joining, adding something). Where the result
 * decides which page comes next (signing in), wait for it instead.
 */
export function useNavigateFirst() {
  const problem = useProblem()

  async function run<T>(options: {
    to: string
    backTo: string
    task: () => Promise<T>
    onDone?: (result: T) => void | Promise<void>
    /** Words for the pop-up when the task fails (default: the API's own message under `failTitle`). */
    describe?: (error: unknown) => { title: string, message: string }
    failTitle?: string
  }) {
    void navigateTo(options.to) // not awaited: the task starts while the next page opens
    try {
      const result = await options.task()
      await options.onDone?.(result)
    }
    catch (e) {
      const words = options.describe?.(e) ?? { title: options.failTitle ?? 'That did not work', message: parseApiError(e).message }
      problem.show({ ...words, backTo: options.backTo })
    }
  }
  return { run }
}
