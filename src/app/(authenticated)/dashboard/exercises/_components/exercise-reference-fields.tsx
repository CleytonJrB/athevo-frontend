"use client"

import { useCallback } from "react"
import { Controller, type Control } from "react-hook-form"
import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { AsyncPaginatedMultiSelect } from "@/components/ui/async-paginated-multi-select"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import type { ExerciseFormValues } from "@/lib/exercises/exercise-form"
import { listExerciseReferences } from "@/services/exercises-service"
import type { ExerciseReferenceKind } from "@/types/exercise"

function useReferencePage(kind: ExerciseReferenceKind) {
  return useCallback(async (page: number, search: string, signal: AbortSignal) => {
    const result = await listExerciseReferences(kind, page, search, signal)
    return { items: result.items.map((item) => ({ value: item.id, label: item.name })),
      hasMore: result.page * result.pageSize < result.totalCount }
  }, [kind])
}

export function ExerciseCategoryField({ control, scope, disabled }: { control: Control<ExerciseFormValues>; scope: ExerciseQueryScope; disabled?: boolean }) {
  const loadPage = useReferencePage("categories")
  return <Controller control={control} name="category" render={({ field, fieldState }) => <div className="space-y-2">
    <label className="text-sm font-medium" htmlFor="exercise-category">Categoria</label>
    <AsyncPaginatedSelect id="exercise-category" value={field.value?.value ?? ""} enabled={!disabled}
      selectedOption={field.value ? { value: field.value.value, label: field.value.label + (field.value.unavailable ? " (indisponível)" : "") } : undefined}
      onChange={() => undefined} onOptionChange={field.onChange} onBlur={field.onBlur}
      queryKey={exerciseKeys.references(scope, "categories")} loadPage={loadPage}
      invalid={fieldState.invalid || field.value?.unavailable}
      emptyOptionLabel="Sem categoria" emptyResultsLabel="Nenhuma categoria encontrada."
      loadingLabel="Carregando categorias..." listAriaLabel="Categorias" searchAriaLabel="Pesquisar categoria"
      searchPlaceholder="Pesquisar categoria..." selectedValueFallback="Categoria selecionada" />
    {fieldState.error && <p role="alert" className="text-xs text-error">{fieldState.error.message}</p>}
  </div>} />
}

export function ExerciseMultiReferenceField({ control, scope, name, label, excludedValues = [], maxValues = 50, disabled }: {
  control: Control<ExerciseFormValues>
  scope: ExerciseQueryScope
  name: "primaryMuscles" | "secondaryMuscles" | "equipment"
  label: string
  excludedValues?: string[]
  maxValues?: number
  disabled?: boolean
}) {
  const kind = name === "equipment" ? "equipment" : "muscles"
  const loadPage = useReferencePage(kind)
  return <Controller control={control} name={name} render={({ field, fieldState }) => <div className="space-y-2">
    <label htmlFor={`exercise-${name}`} className="text-sm font-medium">{label}</label>
    <AsyncPaginatedMultiSelect id={`exercise-${name}`} label={label} placeholder={`Pesquisar ${label.toLowerCase()}...`}
      queryKey={exerciseKeys.references(scope, kind)} loadPage={loadPage} value={field.value} onChange={field.onChange}
      disabled={disabled}
      excludedValues={excludedValues} maxValues={maxValues} invalid={fieldState.invalid}
      describedBy={fieldState.error ? `error-${name}` : undefined} />
    {fieldState.error && <p role="alert" id={`error-${name}`} className="text-xs text-error">{fieldState.error.message}</p>}
  </div>} />
}
