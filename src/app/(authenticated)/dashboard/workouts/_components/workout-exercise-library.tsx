"use client"

import { memo, useEffect, useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { Loader2, Plus, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/ui/data-pagination"
import { exerciseKeys } from "@/lib/exercises/exercise-query-keys"
import { listExercises } from "@/services/exercises-service"
import type { ExerciseListItem, ExerciseScope } from "@/types/exercise"
import type { WorkoutScope } from "@/lib/workouts/workout-query-keys"
import { ExerciseFilters } from "../../exercises/_components/exercise-filters"

export const WorkoutExerciseLibrary = memo(function WorkoutExerciseLibrary({ scope, disabled, onAdd, onView }: {
  scope: WorkoutScope; disabled: boolean; onAdd: (exercise: ExerciseListItem) => void; onView: (id: string) => void
}) {
  const [search, setSearch] = useState("")
  const [debounced, setDebounced] = useState("")
  const [origin, setOrigin] = useState<ExerciseScope>("all")
  const [references, setReferences] = useState<{ categoryId?: string; muscleId?: string; equipmentId?: string }>({})
  const [page, setPage] = useState(1)
  useEffect(() => { const timer = setTimeout(() => setDebounced(search.trim()), 300); return () => clearTimeout(timer) }, [search])
  const filters = { page, pageSize: 10, search: debounced || undefined, ...references, isCustom: origin === "all" ? undefined : origin === "custom", languageCode: "pt-BR" as const }
  const query = useQuery({ queryKey: [...exerciseKeys.all(scope), "workout-picker", filters], queryFn: ({ signal }) => listExercises(filters, signal),
    retry: false, staleTime: 0, gcTime: 0, meta: { skipGlobalErrorToast: true } })
  const paused = query.fetchStatus === "paused"
  const unavailable = query.isError || paused
  return <div className="min-w-0 space-y-3 rounded-lg border border-border bg-surface p-4">
    <h2 className="text-sm font-semibold">Biblioteca de Exercícios</h2>
    <ExerciseFilters compact cacheScope={scope} ready search={search} scope={origin} onSearchChange={(value) => { setSearch(value); setPage(1) }}
      onScopeChange={(value) => { setOrigin(value); setPage(1) }} {...references} fetching={query.isFetching}
      total={!unavailable && query.data ? query.data.totalCount : null} hasActiveFilters={Boolean(search || origin !== "all" || Object.values(references).some(Boolean))}
      onReferenceChange={(kind, value) => { setReferences((old) => ({ ...old, [kind === "categories" ? "categoryId" : kind === "muscles" ? "muscleId" : "equipmentId"]: value || undefined })); setPage(1) }}
      onClearFilters={() => { setSearch(""); setDebounced(""); setOrigin("all"); setReferences({}); setPage(1) }} />
    {unavailable ? <div role="alert" className="space-y-3 py-4 text-sm"><p>{paused ? "Você está offline." : "Não foi possível carregar a biblioteca."}</p>
      <Button type="button" variant="outline" disabled={query.isFetching || paused} onClick={() => void query.refetch()}><RefreshCw />Tentar novamente</Button>
    </div> : query.isPending ? <p role="status" className="flex items-center gap-2 py-5 text-sm"><Loader2 className="size-4 animate-spin" />Carregando exercícios...</p>
      : !query.data.items.length ? <p role="status" className="py-5 text-sm text-on-surface-variant">Nenhum exercício encontrado.</p>
        : <ul className="min-w-0 space-y-2">{query.data.items.map((exercise) => <li key={exercise.id} className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-border bg-surface-container-low p-2.5">
          <div className="min-w-0 flex-1">
            <Button type="button" variant="ghost" onClick={() => onView(exercise.id)} aria-label={`Ver detalhes de ${exercise.name}`}
              className="h-auto w-full justify-start whitespace-normal rounded-none p-0 text-left text-xs font-medium text-on-surface hover:bg-transparent hover:text-primary-container"><span className="min-w-0 break-words">{exercise.name}</span></Button>
            <p className="mt-0.5 truncate text-[11px] text-on-surface-variant" title={exercise.primaryMuscles.map((m) => m.name).join(", ")}>{exercise.primaryMuscles[0]?.name || "Músculos não informados"} · {exercise.isCustom ? "Da academia" : "Catálogo"}</p>
          </div>
          <Button type="button" size="xs" variant="outline" className="h-7 border-border bg-surface-container text-[11px] text-primary-container hover:bg-primary-container hover:text-primary-foreground" disabled={disabled} onClick={() => onAdd(exercise)} aria-label={`Adicionar ${exercise.name}`}><Plus />Adicionar</Button>
        </li>)}</ul>}
    {!unavailable && query.data && <DataPagination compact page={page} pageSize={10} total={query.data.totalCount} itemLabel="itens" onPageChange={setPage} className="border-0 bg-transparent px-0 py-0 sm:px-0" />}
  </div>
})
