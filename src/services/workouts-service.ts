import axios, { isAxiosError } from "axios"
import type { WorkoutDetail, WorkoutFilters, WorkoutListItem, WorkoutPage, WorkoutPerson, WorkoutPublishInput,
  WorkoutRevision, WorkoutTemplateDetail, WorkoutTemplateListItem, WorkoutWriteResult, WorkoutDraftInput, WorkoutContentInput, WorkoutTemplateWriteResult } from "@/types/workout"

interface Problem { code?: string; errors?: Record<string, string[]>; detail?: string; title?: string }
export class WorkoutServiceError extends Error {
  constructor(message: string, public readonly status?: number, public readonly code?: string,
    public readonly fields?: Record<string, string[]>, public readonly uncertain = false) {
    super(message); this.name = "WorkoutServiceError"
  }
}
function failure(error: unknown, write = false): never {
  if (!isAxiosError<Problem>(error)) throw error
  if (axios.isCancel(error)) throw error
  const status = error.response?.status
  const problem = error.response?.data
  const uncertain = write && (!status || status >= 500 || status === 408)
  const message = status === 401 ? "Sua sessão expirou. Entre novamente para continuar."
    : status === 403 ? "Você não tem acesso a esta operação na academia atual."
    : status === 404 ? "A ficha, revisão ou modelo não está disponível no seu escopo."
    : status === 429 ? "Muitas consultas foram realizadas. Aguarde antes de tentar novamente."
    : status === 409 ? problem?.detail ?? "Os dados foram alterados. Recarregue antes de confirmar novamente."
    : uncertain ? "Não foi possível confirmar a operação. Confira os dados atualizados antes de tentar novamente."
    : status && status < 500 ? problem?.detail ?? problem?.title ?? "Confira os dados informados."
    : "Não foi possível conectar ao serviço de treinos. Tente novamente em alguns instantes."
  throw new WorkoutServiceError(message, status, problem?.code, problem?.errors, uncertain)
}
async function read<T>(path: string, signal?: AbortSignal, params?: object) {
  try { return (await axios.get<T>(`/api/${path}`, { signal, params, timeout: 20_000 })).data }
  catch (error) { return failure(error) }
}
export function listWorkouts(params: WorkoutFilters, signal?: AbortSignal) { return read<WorkoutPage<WorkoutListItem>>("workouts", signal, params) }
export function getWorkout(id: string, signal?: AbortSignal) { return read<WorkoutDetail>(`workouts/${id}`, signal) }
export function getWorkoutRevision(id: string, revisionId: string, signal?: AbortSignal) { return read<WorkoutRevision>(`workouts/${id}/revisions/${revisionId}`, signal) }
export function listWorkoutTemplates(params: { search?: string; page: number; pageSize: number }, signal?: AbortSignal) { return read<WorkoutPage<WorkoutTemplateListItem>>("workout-templates", signal, params) }
export function getWorkoutTemplate(id: string, signal?: AbortSignal) { return read<WorkoutTemplateDetail>(`workout-templates/${id}`, signal) }
export function getWorkoutEdit(id: string, signal?: AbortSignal) { return read<WorkoutRevision>(`workouts/${id}/edit`, signal) }
export function listMyWorkouts(page: number, signal?: AbortSignal) { return read<WorkoutPage<WorkoutListItem>>("me/workouts", signal, { page, pageSize: 10 }) }
export function getMyWorkoutRevision(id: string, revisionId: string, signal?: AbortSignal) { return read<WorkoutRevision>(`me/workouts/${id}/revisions/${revisionId}`, signal) }
export function getWorkoutResponsible(studentId: string, signal?: AbortSignal) {
  return read<{ responsibleInstructor: WorkoutPerson | null }>(`workouts/eligible-students/${studentId}/responsible-instructor`, signal)
}
export async function saveWorkout(input: WorkoutDraftInput, target: { id: string; version: string } | { studentTenantUserId: string }) {
  try {
    const response = "id" in target
      ? await axios.put<WorkoutWriteResult>(`/api/workouts/${target.id}/draft`, { ...input, version: target.version }, { timeout: 25_000 })
      : await axios.post<WorkoutWriteResult>("/api/workouts", { ...input, studentTenantUserId: target.studentTenantUserId }, { timeout: 25_000 })
    return response.data
  } catch (error) { return failure(error, true) }
}
export async function saveWorkoutTemplate(input: WorkoutContentInput, target?: { id: string; version: string }) {
  try {
    const response = target
      ? await axios.put<WorkoutTemplateWriteResult>(`/api/workout-templates/${target.id}`, { ...input, version: target.version }, { timeout: 25_000 })
      : await axios.post<WorkoutTemplateWriteResult>("/api/workout-templates", input, { timeout: 25_000 })
    return response.data
  } catch (error) { return failure(error, true) }
}
export async function listWorkoutStudents(page: number, search: string, signal: AbortSignal) {
  try { return await read<WorkoutPage<{ student: WorkoutPerson; isActive: boolean }>>("workouts/eligible-students", signal, { page, pageSize: 10, search: search || undefined }) }
  catch (error) {
    if (error instanceof WorkoutServiceError && error.status === 404)
      throw new WorkoutServiceError("A consulta de alunos para treinos não está disponível na API. Confira se o backend está atualizado e reinicie a API.", error.status, error.code, error.fields)
    throw error
  }
}
export async function workoutTransition(id: string, action: "publish" | "archive" | "revisions", input: WorkoutPublishInput) {
  try { return (await axios.post<WorkoutWriteResult>(`/api/workouts/${id}/${action}`, input, { timeout: 25_000 })).data }
  catch (error) { return failure(error, true) }
}
export async function deleteWorkoutDraft(id: string, version: string) {
  try { await axios.delete(`/api/workouts/${id}/draft`, { params: { version }, timeout: 25_000 }) }
  catch (error) { return failure(error, true) }
}
export async function deleteWorkoutTemplate(id: string, version: string) {
  try { await axios.delete(`/api/workout-templates/${id}`, { params: { version }, timeout: 25_000 }) }
  catch (error) { return failure(error, true) }
}
export async function instantiateWorkoutTemplate(id: string, version: string, studentTenantUserId: string) {
  try { return (await axios.post<WorkoutWriteResult>(`/api/workout-templates/${id}/instantiate`, { version, studentTenantUserId }, { timeout: 25_000 })).data }
  catch (error) { return failure(error, true) }
}
