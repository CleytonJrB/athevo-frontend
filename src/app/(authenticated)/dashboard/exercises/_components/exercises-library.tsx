"use client"

import { useEffect, useState } from "react"
import { AlertTriangle, ShieldAlert } from "lucide-react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useSearchParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/ui/data-pagination"
import { useExerciseScope } from "@/hooks/use-exercise-scope"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import { exerciseLibraryHref, exerciseLibrarySearch, readExerciseLibraryState } from "@/lib/exercises/exercise-navigation"
import { exercisePageAfterDelete } from "@/lib/exercises/exercise-media"
import { exerciseLibraryView } from "@/lib/exercises/exercise-library-state"
import {
  ExerciseServiceError,
  listExercises,
} from "@/services/exercises-service"
import type { ExerciseScope } from "@/types/exercise"

import { ExerciseCard, ExerciseCardSkeleton } from "./exercise-card"
import { ExerciseEmptyList } from "./exercise-empty-list"
import { ExerciseDetailsSheet } from "./exercise-details-sheet"
import { ExerciseFilters } from "./exercise-filters"
import { ExercisesPageHeader } from "./exercises-page-header"

const pageSize = 10

export function ExercisesLibrary() {
  const { scope, ready, loading, scopeId } = useExerciseScope()
  return <ExercisesLibraryBody key={scopeId} cacheScope={scope} ready={ready} sessionLoading={loading} />
}

function ExercisesLibraryBody({ cacheScope, ready, sessionLoading }: { cacheScope: ExerciseQueryScope; ready: boolean; sessionLoading: boolean }) {
  const params = useSearchParams()
  const initial = readExerciseLibraryState(params)
  const [search, setSearch] = useState(initial.search)
  const [debouncedSearch, setDebouncedSearch] = useState(initial.search)
  const [scope, setScope] = useState<ExerciseScope>(initial.scope)
  const [page, setPage] = useState(initial.page)
  const [categoryId, setCategoryId] = useState(initial.categoryId)
  const [muscleId, setMuscleId] = useState(initial.muscleId)
  const [equipmentId, setEquipmentId] = useState(initial.equipmentId)
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(null)

  useEffect(() => {
    if (search.trim() === debouncedSearch) return
    const timeout = window.setTimeout(() => {
      setDebouncedSearch(search.trim())
      setPage(1)
    }, 300)

    return () => window.clearTimeout(timeout)
  }, [search, debouncedSearch])

  useEffect(() => {
    window.history.replaceState(window.history.state, "", exerciseLibraryHref({ page, scope, search: debouncedSearch, categoryId, muscleId, equipmentId }))
  }, [page, scope, debouncedSearch, categoryId, muscleId, equipmentId])

  const isCustom = scope === "all" ? undefined : scope === "custom"
  const exercisesQuery = useQuery({
    queryKey: exerciseKeys.list(cacheScope, { isCustom, page, pageSize, search: debouncedSearch, categoryId, muscleId, equipmentId }),
    queryFn: ({ signal }) =>
      listExercises(
        {
          isCustom,
          categoryId,
          muscleId,
          equipmentId,
          languageCode: "pt-BR",
          page,
          pageSize,
          search: debouncedSearch || undefined,
        },
        signal,
      ),
    enabled: ready,
    retry: false,
    placeholderData: keepPreviousData,
    meta: { skipGlobalErrorToast: true },
  })

  function handleScopeChange(nextScope: ExerciseScope) {
    setScope(nextScope)
    setPage(1)
  }

  function clearFilters() {
    setSearch("")
    setDebouncedSearch("")
    setScope("all")
    setCategoryId(undefined)
    setMuscleId(undefined)
    setEquipmentId(undefined)
    setPage(1)
  }

  const exercises = exercisesQuery.data?.items ?? []
  const total = exercisesQuery.data?.totalCount ?? 0
  const hasActiveFilters = scope !== "all" || debouncedSearch.length > 0 || Boolean(categoryId || muscleId || equipmentId)
  const view = exerciseLibraryView({ sessionLoading, ready, pending: exercisesQuery.isPending,
    error: exercisesQuery.isError, paused: exercisesQuery.fetchStatus === "paused", total, filtered: hasActiveFilters })
  const isPending = view === "loading"
  const isAccessDenied =
    exercisesQuery.error instanceof ExerciseServiceError &&
    exercisesQuery.error.status === 403

  return (
    <>
      <ExercisesPageHeader canCreate={ready && view !== "offline" && !exercisesQuery.isError && exercisesQuery.data?.canCreate === true}
        newHref={`/dashboard/exercises/new${exerciseLibrarySearch({ page, scope, search: debouncedSearch, categoryId, muscleId, equipmentId })}`} />

      <ExerciseFilters
        search={search}
        scope={scope}
        onSearchChange={setSearch}
        onScopeChange={handleScopeChange}
        cacheScope={cacheScope}
        ready={ready}
        categoryId={categoryId}
        muscleId={muscleId}
        equipmentId={equipmentId}
        onReferenceChange={(kind, value) => {
          if (kind === "categories") setCategoryId(value || undefined)
          else if (kind === "muscles") setMuscleId(value || undefined)
          else setEquipmentId(value || undefined)
          setPage(1)
        }}
        total={ready && exercisesQuery.data && !exercisesQuery.isError && view !== "offline" ? total : null}
        fetching={isPending || exercisesQuery.isFetching}
        hasActiveFilters={hasActiveFilters}
        onClearFilters={clearFilters}
      />

      <section id="exercises-list" aria-busy={isPending || exercisesQuery.isFetching}>
        {view === "context-error" || view === "offline" ? (
          <div role="alert" className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-outline-variant bg-surface-container-low p-8 text-center">
            <AlertTriangle aria-hidden="true" className="mb-3 size-6 text-error" />
            <h2 className="font-semibold">{view === "offline" ? "Sem conexão com a internet" : "Não foi possível carregar os exercícios"}</h2>
            <p className="mt-2 max-w-md text-sm text-on-surface-variant">{view === "offline"
              ? "A consulta está pausada. Verifique sua conexão para tentar novamente."
              : "Não foi possível validar sua sessão e a academia atual. Verifique se o serviço está disponível e recarregue a página."}</p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Button type="button" variant="outline" onClick={() => window.location.reload()}>Recarregar página</Button>
              {view === "context-error" && <Button href="/login" variant="outline">Entrar novamente</Button>}
            </div>
          </div>
        ) : view === "error" ? (
          <div role="alert" className="flex min-h-56 flex-col items-center justify-center rounded-lg border border-outline-variant bg-surface-container-low p-8 text-center">
            {isAccessDenied ? <ShieldAlert aria-hidden="true" className="mb-3 size-6 text-error" /> : <AlertTriangle aria-hidden="true" className="mb-3 size-6 text-error" />}
            <p className="font-medium text-on-surface">
              {isAccessDenied
                ? "Acesso indisponível"
                : "Não foi possível carregar os exercícios"}
            </p>
            <p className="mt-1 max-w-md text-sm text-on-surface-variant">
              {exercisesQuery.error instanceof ExerciseServiceError ? exercisesQuery.error.message : "Verifique sua conexão ou tente novamente em alguns instantes."}
            </p>
            {!isAccessDenied && (
              <Button
                type="button"
                variant="outline"
                disabled={exercisesQuery.isFetching}
                className="mt-5 border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-high"
                onClick={() => exercisesQuery.refetch()}
              >
                Tentar novamente
              </Button>
            )}
          </div>
        ) : view === "empty" || view === "filtered-empty" ? (
          <ExerciseEmptyList
            filtered={hasActiveFilters}
            onClearFilters={clearFilters}
          />
        ) : (
          <>
            {isPending && <span role="status" className="sr-only">Carregando exercícios...</span>}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {isPending
                ? Array.from({ length: 6 }, (_, index) => (
                    <ExerciseCardSkeleton key={index} />
                  ))
                : exercises.map((exercise) => (
                    <ExerciseCard
                      key={exercise.id}
                      exercise={exercise}
                      onSelect={(item) => setSelectedExerciseId(item.id)}
                    />
                  ))}
            </div>
            {!isPending && <DataPagination
              page={page}
              pageSize={pageSize}
              total={total}
              anchorId="exercises-list"
              itemLabel="exercícios"
              onPageChange={setPage}
              className="mt-5 border-t border-border"
            />}
          </>
        )}
      </section>

      <ExerciseDetailsSheet
        libraryState={{ page, scope, search: debouncedSearch, categoryId, muscleId, equipmentId }}
        onDeleted={() => {
          setSelectedExerciseId(null)
          setPage(exercisePageAfterDelete(page, total, pageSize))
        }}
        exerciseId={selectedExerciseId}
        open={ready && selectedExerciseId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedExerciseId(null)
        }}
      />
    </>
  )
}
