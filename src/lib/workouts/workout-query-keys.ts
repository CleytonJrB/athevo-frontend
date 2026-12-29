export interface WorkoutScope { tenantId: string; userId: string; role: string }
export const workoutKeys = {
  all: (s: WorkoutScope) => ["workouts", s.tenantId, s.userId, s.role] as const,
  list: (s: WorkoutScope, filters: object) => [...workoutKeys.all(s), "list", filters] as const,
  detail: (s: WorkoutScope, id: string) => [...workoutKeys.all(s), "detail", id] as const,
  revision: (s: WorkoutScope, id: string, revision: string) => [...workoutKeys.all(s), "revision", id, revision] as const,
  templates: (s: WorkoutScope, filters: object) => [...workoutKeys.all(s), "templates", filters] as const,
  template: (s: WorkoutScope, id: string) => [...workoutKeys.all(s), "template", id] as const,
  edit: (s: WorkoutScope, id: string) => [...workoutKeys.all(s), "edit", id] as const,
  responsible: (s: WorkoutScope, id: string) => [...workoutKeys.all(s), "responsible", id] as const,
  students: (s: WorkoutScope) => [...workoutKeys.all(s), "eligible-students"] as const,
  ownList: (s: WorkoutScope, page: number) => [...workoutKeys.all(s), "own", "list", page] as const,
  ownRevision: (s: WorkoutScope, id: string, revision: string) => [...workoutKeys.all(s), "own", "revision", id, revision] as const,
}
