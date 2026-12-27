import type { ExerciseScope } from "@/types/exercise"

export interface ExerciseLibraryState {
  page: number
  search: string
  scope: ExerciseScope
  categoryId?: string
  muscleId?: string
  equipmentId?: string
}

const referenceKeys = ["categoryId", "muscleId", "equipmentId"] as const
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function readExerciseLibraryState(params: { get: (name: string) => string | null }): ExerciseLibraryState {
  const page = Number(params.get("page") ?? 1)
  const origin = params.get("scope")
  return {
    page: Number.isSafeInteger(page) && page > 0 && page <= 214748364 ? page : 1,
    search: (params.get("search") ?? "").slice(0, 200),
    scope: origin === "catalog" || origin === "custom" ? origin : "all",
    ...Object.fromEntries(referenceKeys.flatMap((key) => {
      const value = params.get(key)
      return value && uuid.test(value) ? [[key, value]] : []
    })),
  }
}

export function exerciseLibrarySearch(state: ExerciseLibraryState) {
  const params = new URLSearchParams()
  if (state.page > 1) params.set("page", String(state.page))
  if (state.search) params.set("search", state.search)
  if (state.scope !== "all") params.set("scope", state.scope)
  for (const key of referenceKeys) if (state[key] && uuid.test(state[key])) params.set(key, state[key])
  const query = params.toString()
  return query ? `?${query}` : ""
}

export function exerciseLibraryHref(state: ExerciseLibraryState) {
  return `/dashboard/exercises${exerciseLibrarySearch(state)}`
}
