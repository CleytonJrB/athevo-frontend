import type { ExerciseAttribution } from "@/types/exercise"

export type WorkoutStatus = "Draft" | "Published" | "Archived"
export type WorkoutValidity = "Current" | "Expired"
export interface WorkoutPage<T> { items: T[]; page: number; pageSize: number; totalCount: number }
export interface WorkoutPerson { tenantUserId: string; firstName: string; lastName: string }
export interface WorkoutCapabilities { canEdit: boolean; canDelete: boolean; canPrepareRevision: boolean }
export interface WorkoutListItem {
  id: string; revisionId: string; name: string; editorialStatus: WorkoutStatus; validity: WorkoutValidity | null
  student: WorkoutPerson; responsibleInstructor: WorkoutPerson | null; revisionNumber: number
  startsOn: string | null; endsOn: string | null; capabilities: WorkoutCapabilities
  objective: string | null; divisionCount: number
}
export interface WorkoutRevisionHeader {
  id: string; number: number; name: string; editorialStatus: WorkoutStatus; validity: WorkoutValidity | null
  objective: string | null; weeklySessions: number | null; startsOn: string | null; endsOn: string | null
  responsibleInstructorTenantUserId: string | null; responsibleInstructor: WorkoutPerson | null
}
export interface WorkoutDetail {
  id: string; version: string | null; student: WorkoutPerson; revisions: WorkoutRevisionHeader[]; capabilities: WorkoutCapabilities
}
export interface WorkoutExercise {
  id: string; name: string; isAvailable: boolean
  sourceAttribution: ExerciseAttribution | null; textAttribution: ExerciseAttribution | null
}
export interface WorkoutTemplateItem {
  id: string; exerciseId: string; mode: "Repetitions" | "Time" | null; sets: number | null
  repetitionMin: number | null; repetitionMax: number | null; durationSeconds: number | null
  restSeconds: number | null; notes: string | null; exercise: WorkoutExercise
}
export interface WorkoutItem extends WorkoutTemplateItem { loadValue: number | null; loadUnit: string | null }
export interface WorkoutDivision<T = WorkoutItem> { id: string; name: string; notes: string | null; items: T[] }
export interface WorkoutRevision {
  workoutId: string; version: string | null; student: WorkoutPerson; revision: WorkoutRevisionHeader
  notes: string | null; divisions: WorkoutDivision[]; capabilities: WorkoutCapabilities
}
export interface WorkoutTemplateCapabilities { canEdit: boolean; canDelete: boolean; canInstantiate: boolean }
export interface WorkoutTemplateListItem {
  id: string; name: string; objective: string | null; weeklySessions: number | null
  version: string; capabilities: WorkoutTemplateCapabilities
}
export interface WorkoutTemplateDetail extends WorkoutTemplateListItem {
  notes: string | null; divisions: WorkoutDivision<WorkoutTemplateItem>[]
}
export interface WorkoutFilters {
  search?: string; studentTenantUserId?: string; responsibleInstructorTenantUserId?: string
  editorialStatus?: WorkoutStatus; validity?: WorkoutValidity; page: number; pageSize: number
}
export interface WorkoutWriteResult {
  id: string; revisionId: string; version: string; editorialStatus: WorkoutStatus
  capabilities: WorkoutCapabilities; pendingRequirements: string[]
}
export interface WorkoutPublishInput {
  version: string; replacementWorkoutId?: string; replacementRevisionId?: string; replacementVersion?: string
}
export interface WorkoutPrescriptionInput {
  id?: string; exerciseId: string; mode: "Repetitions" | "Time" | null; sets: number | null
  repetitionMin: number | null; repetitionMax: number | null; durationSeconds: number | null
  restSeconds: number | null; notes: string | null
}
export interface WorkoutContentInput<T = WorkoutPrescriptionInput> {
  name: string; objective: string | null; weeklySessions: number | null; notes: string | null
  divisions: { id?: string; name: string; notes: string | null; items: T[] }[]
}
export interface WorkoutDraftInput extends WorkoutContentInput<WorkoutPrescriptionInput & { loadValue: number | null; loadUnit: string | null }> {
  endsOn: string | null
}
export interface WorkoutTemplateWriteResult { id: string; version: string; capabilities: WorkoutTemplateCapabilities }
