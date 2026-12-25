export interface ExerciseQueryScope {
  tenantId: string
  userId: string
  role: string
}

export const exerciseKeys = {
  all: (scope: ExerciseQueryScope) => ["exercises", scope.tenantId, scope.userId, scope.role] as const,
  list: (scope: ExerciseQueryScope, filters: object) => [...exerciseKeys.all(scope), "list", "pt-BR", filters] as const,
  detail: (scope: ExerciseQueryScope, id: string | null) => [...exerciseKeys.all(scope), "detail", "pt-BR", id] as const,
  edit: (scope: ExerciseQueryScope, id: string) => [...exerciseKeys.all(scope), "edit", id] as const,
  references: (scope: ExerciseQueryScope, kind: string) => [...exerciseKeys.all(scope), "references", kind] as const,
}
