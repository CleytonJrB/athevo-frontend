import type { WorkoutStatus, WorkoutValidity } from "@/types/workout"

export interface WorkoutLibraryState {
  view: "workouts" | "templates"; search: string; page: number; templateSearch: string; templatePage: number
  studentTenantUserId: string; responsibleInstructorTenantUserId: string; editorialStatus: WorkoutStatus | ""; validity: WorkoutValidity | ""
}
export const workoutUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function readWorkoutState(params: { get: (key: string) => string | null }): WorkoutLibraryState {
  const page = (key: string) => { const n = Number(params.get(key)); return Number.isSafeInteger(n) && n > 0 ? n : 1 }
  const id = (key: string) => { const value = params.get(key) ?? ""; return workoutUuid.test(value) ? value : "" }
  const status = params.get("editorialStatus")
  const validity = params.get("validity")
  return { view: params.get("view") === "templates" ? "templates" : "workouts", search: (params.get("search") ?? "").slice(0, 200), page: page("page"),
    templateSearch: (params.get("templateSearch") ?? "").slice(0, 200), templatePage: page("templatePage"), studentTenantUserId: id("studentTenantUserId"),
    responsibleInstructorTenantUserId: id("responsibleInstructorTenantUserId"), editorialStatus: status === "Draft" || status === "Published" || status === "Archived" ? status : "",
    validity: validity === "Current" || validity === "Expired" ? validity : "" }
}
export function workoutSearch(state: WorkoutLibraryState) {
  const p = new URLSearchParams()
  for (const [key, value] of Object.entries(state)) if (value && value !== 1 && !(key === "view" && value === "workouts")) p.set(key, String(value))
  return p.size ? `?${p}` : ""
}
export function workoutLibraryHref(state: WorkoutLibraryState) { return `/dashboard/workouts${workoutSearch(state)}` }
export function workoutDetailHref(id: string, state: WorkoutLibraryState, template = false) {
  return `/dashboard/workouts/${template ? "templates/" : ""}${id}${workoutSearch(state)}`
}
export function workoutEditorHref(state: WorkoutLibraryState, template = false, id?: string) {
  return `/dashboard/workouts/${template ? "templates/" : ""}${id ? `${id}/edit` : "new"}${workoutSearch(state)}`
}
export function workoutPersonName(person: { firstName: string; lastName: string } | null) {
  return person ? `${person.firstName} ${person.lastName}`.trim() : "Sem professor responsável"
}
export function workoutDate(date: string | null) {
  if (!date) return "Não definida"
  const [year, month, day] = date.split("-")
  return `${day}/${month}/${year}`
}
