"use client"

import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { workoutKeys, type WorkoutScope } from "@/lib/workouts/workout-query-keys"
import { workoutPersonName } from "@/lib/workouts/workout-navigation"
import { listWorkoutStudents } from "@/services/workouts-service"

export function WorkoutStudentSelect({ id, scope, value, onChange, enabled = true, allowAll = false, size = "default" }: {
  id: string; scope: WorkoutScope; value: string; onChange: (value: string) => void; enabled?: boolean; allowAll?: boolean; size?: "default" | "sm"
}) {
  return <AsyncPaginatedSelect id={id} value={value} onChange={onChange} enabled={enabled} size={size}
    triggerClassName="border-border" popupClassName="border-border"
    queryKey={workoutKeys.students(scope)} emptyOptionLabel={allowAll ? "Todos os alunos" : "Nenhum aluno selecionado"} placeholder={allowAll ? "Todos os alunos" : "Selecione um aluno"}
    selectedValueFallback="Aluno selecionado" emptyResultsLabel="Nenhum aluno disponível no seu escopo."
    listAriaLabel="Alunos elegíveis para treinos" searchAriaLabel="Buscar aluno por nome" searchPlaceholder="Buscar por nome..."
    loadingLabel="Carregando alunos..." loadPage={async (page, search, signal) => {
      const result = await listWorkoutStudents(page, search, signal)
      return { items: result.items.map(({ student, isActive }) => ({ value: student.tenantUserId,
        label: `${workoutPersonName(student)}${isActive ? "" : " · Cadastro inativo"}` })), hasMore: page * result.pageSize < result.totalCount }
    }} />
}
