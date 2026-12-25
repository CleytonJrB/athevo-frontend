import type { ExerciseScope } from "@/types/exercise"

export interface ExerciseLibraryState {
  page: number
  search: string
  scope: ExerciseScope
}

export function readExerciseLibraryState(params: { get: (name: string) => string | null }): ExerciseLibraryState {
  const page = Number(params.get("page") ?? 1)
  const origin = params.get("scope")
  return {
    page: Number.isSafeInteger(page) && page > 0 && page <= 214748364 ? page : 1,
    search: (params.get("search") ?? "").slice(0, 200),
    scope: origin === "catalog" || origin === "custom" ? origin : "all",
  }
}

export function exerciseLibrarySearch(state: ExerciseLibraryState) {
  const params = new URLSearchParams()
  if (state.page > 1) params.set("page", String(state.page))
  if (state.search) params.set("search", state.search)
  if (state.scope !== "all") params.set("scope", state.scope)
  const query = params.toString()
  return query ? `?${query}` : ""
}

export function exerciseLibraryHref(state: ExerciseLibraryState) {
  return `/dashboard/exercises${exerciseLibrarySearch(state)}`
}
