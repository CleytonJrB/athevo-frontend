import type { AsyncMultiSelectOption } from "@/components/ui/async-paginated-multi-select"
import type { ExerciseEdit, ExerciseWriteInput } from "@/types/exercise"

export interface ExerciseFormValues {
  name: string
  description: string
  category: AsyncMultiSelectOption | null
  primaryMuscles: AsyncMultiSelectOption[]
  secondaryMuscles: AsyncMultiSelectOption[]
  equipment: AsyncMultiSelectOption[]
}

export function exerciseFormDefaults(edit?: ExerciseEdit): ExerciseFormValues {
  const option = (item: { id: string; name: string; isAvailable: boolean }) => ({ value: item.id, label: item.name, unavailable: !item.isAvailable })
  return {
    name: edit?.name ?? "", description: edit?.description ?? "",
    category: edit?.category ? option(edit.category) : null,
    primaryMuscles: edit?.muscles.filter((item) => item.role === 1).map(option) ?? [],
    secondaryMuscles: edit?.muscles.filter((item) => item.role === 2).map(option) ?? [],
    equipment: edit?.equipment.map(option) ?? [],
  }
}

export function exerciseFormInput(fields: ExerciseFormValues): ExerciseWriteInput {
  return {
    name: fields.name.trim(), description: fields.description.trim(), categoryId: fields.category?.value ?? null,
    muscles: [...fields.primaryMuscles.map((item) => ({ muscleId: item.value, role: "Primary" as const })),
      ...fields.secondaryMuscles.map((item) => ({ muscleId: item.value, role: "Secondary" as const }))],
    equipmentIds: fields.equipment.map((item) => item.value),
  }
}

export function exerciseFormHasUnavailable(fields: ExerciseFormValues) {
  return Boolean(fields.category?.unavailable || [...fields.primaryMuscles, ...fields.secondaryMuscles, ...fields.equipment].some((item) => item.unavailable))
}

export function validateExerciseRelations(fields: ExerciseFormValues) {
  const muscles = [...fields.primaryMuscles, ...fields.secondaryMuscles]
  if (muscles.length > 50) return "Selecione até 50 músculos no total."
  if (fields.equipment.length > 50) return "Selecione até 50 equipamentos."
  if (new Set(muscles.map((item) => item.value)).size !== muscles.length
    || new Set(fields.equipment.map((item) => item.value)).size !== fields.equipment.length) return "Remova as seleções duplicadas."
  if (exerciseFormHasUnavailable(fields)) return "Remova ou substitua as referências indisponíveis antes de salvar."
  return null
}
