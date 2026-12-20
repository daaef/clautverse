/**
 * The one "something went wrong" pop-up of the app, for work that happens after the screen has already moved on
 * (see useNavigateFirst). It says what failed in plain words and offers a way back to where the person was.
 */
export interface ProblemState { open: boolean, title: string, message: string, backTo: string | null }

export function useProblem() {
  const state = useState<ProblemState>('problem', () => ({ open: false, title: '', message: '', backTo: null }))
  function show(problem: { title: string, message: string, backTo?: string | null }) {
    state.value = { open: true, title: problem.title, message: problem.message, backTo: problem.backTo ?? null }
  }
  function close() {
    state.value = { ...state.value, open: false }
  }
  return { state, show, close }
}
