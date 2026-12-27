import { Plus } from "lucide-react"

import { Button } from "@/components/ui/button"

export function ExercisesPageHeader({ canCreate = false, newHref }: { canCreate?: boolean; newHref?: string }) {
  return (
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold text-on-surface">Biblioteca de Exercícios</h1>
        <p className="text-sm text-on-surface-variant">Consulte o catálogo padrão e gerencie os exercícios da academia.</p>
      </div>

      {canCreate && <Button
        href={newHref ?? "/dashboard/exercises/new"}
        className="h-9 self-start rounded-md bg-primary-container px-4 text-xs font-semibold text-black hover:bg-primary-container/90 sm:self-auto"
      >
        <Plus aria-hidden="true" className="size-5" />
        Novo Exercício
      </Button>}
    </div>
  )
}
