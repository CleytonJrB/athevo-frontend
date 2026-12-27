import { Dumbbell, SearchX } from "lucide-react"

import { Button } from "@/components/ui/button"

interface ExerciseEmptyListProps {
  filtered: boolean
  onClearFilters: () => void
}

export function ExerciseEmptyList({
  filtered,
  onClearFilters,
}: ExerciseEmptyListProps) {
  const Icon = filtered ? SearchX : Dumbbell

  return (
    <div role="status" className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-lg border border-outline-variant bg-surface-container-low p-8 text-center">
      <Icon aria-hidden="true" className="size-6 text-on-surface-variant" />
      <h2 className="text-base font-semibold text-on-surface">
        {filtered ? "Nenhum resultado para os filtros aplicados" : "Nenhum exercício cadastrado"}
      </h2>
      <p className="mt-1 text-sm text-on-surface-variant">
        {filtered
          ? "Ajuste os termos da busca ou limpe os filtros para ver todos os exercícios."
          : "A biblioteca ainda não possui exercícios disponíveis."}
      </p>

      {filtered && (
        <Button
          type="button"
          variant="outline"
          onClick={onClearFilters}
          className="mt-5 px-2 border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-high"
        >
          Limpar filtros
        </Button>
      )}
    </div>
  )
}
