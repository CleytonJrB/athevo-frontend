export type ExerciseLibraryView = "loading" | "context-error" | "offline" | "error" | "empty" | "filtered-empty" | "ready"

interface Input {
  sessionLoading: boolean
  ready: boolean
  pending: boolean
  error: boolean
  paused: boolean
  total: number
  filtered: boolean
}

export function exerciseLibraryView(state: Input): ExerciseLibraryView {
  if (state.sessionLoading) return "loading"
  if (!state.ready) return "context-error"
  if (state.paused) return "offline"
  if (state.error) return "error"
  if (state.pending) return "loading"
  if (state.total === 0) return state.filtered ? "filtered-empty" : "empty"
  return "ready"
}
