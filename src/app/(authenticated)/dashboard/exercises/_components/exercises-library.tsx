"use client"

import { useEffect, useState } from "react"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { useSearchParams } from "next/navigation"

import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/ui/data-pagination"
import { useExerciseScope } from "@/hooks/use-exercise-scope"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import { exerciseLibraryHref, exerciseLibrarySearch, readExerciseLibraryState } from "@/lib/exercises/exercise-navigation"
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
  const { scope, ready, scopeId } = useExerciseScope()
  return <ExercisesLibraryBody key={scopeId} cacheScope={scope} ready={ready} />
}

function ExercisesLibraryBody({ cacheScope, ready }: { cacheScope: ExerciseQueryScope; ready: boolean }) {
  const params = useSearchParams()
  const initial = readExerciseLibraryState(params)
  const [search, setSearch] = useState(initial.search)
  const [debouncedSearch, setDebouncedSearch] = useState(initial.search)
  const [scope, setScope] = useState<ExerciseScope>(initial.scope)
  const [page, setPage] = useState(initial.page)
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
    window.history.replaceState(window.history.state, "", exerciseLibraryHref({ page, scope, search: debouncedSearch }))
  }, [page, scope, debouncedSearch])

  const isCustom = scope === "all" ? undefined : scope === "custom"
  const exercisesQuery = useQuery({
    queryKey: exerciseKeys.list(cacheScope, { isCustom, page, pageSize, search: debouncedSearch }),
    queryFn: ({ signal }) =>
      listExercises(
        {
          isCustom,
          languageCode: "pt-BR",
          page,
          pageSize,
          search: debouncedSearch || undefined,
        },
        signal,
      ),
    enabled: ready,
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
    setPage(1)
  }

  const exercises = exercisesQuery.data?.items ?? []
  const total = exercisesQuery.data?.totalCount ?? 0
  const isPending = !ready || exercisesQuery.isPending
  const hasActiveFilters = scope !== "all" || debouncedSearch.length > 0
  const isAccessDenied =
    exercisesQuery.error instanceof ExerciseServiceError &&
    exercisesQuery.error.status === 403

  return (
    <>
      <ExercisesPageHeader canCreate={ready && exercisesQuery.data?.canCreate === true}
        newHref={`/dashboard/exercises/new${exerciseLibrarySearch({ page, scope, search: debouncedSearch })}`} />

      <ExerciseFilters
        search={search}
        scope={scope}
        onSearchChange={setSearch}
        onScopeChange={handleScopeChange}
      />

      <section id="exercises-list" aria-busy={exercisesQuery.isFetching}>
        {exercisesQuery.isError ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-lg border border-border bg-surface-glass px-6 text-center">
            <p className="font-medium text-on-surface">
              {isAccessDenied
                ? "Biblioteca de exercícios indisponível"
                : "Não foi possível carregar os exercícios"}
            </p>
            <p className="mt-1 max-w-md text-sm text-on-surface-variant">
              {isAccessDenied
                ? "Confira suas permissões e o acesso operacional à academia."
                : "Verifique sua conexão ou tente novamente em alguns instantes."}
            </p>
            {!isAccessDenied && (
              <Button
                type="button"
                variant="outline"
                className="mt-5 border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-high"
                onClick={() => exercisesQuery.refetch()}
              >
                Tentar novamente
              </Button>
            )}
          </div>
        ) : !isPending && total === 0 ? (
          <ExerciseEmptyList
            filtered={hasActiveFilters}
            onClearFilters={clearFilters}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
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
            <DataPagination
              page={page}
              pageSize={pageSize}
              total={total}
              anchorId="exercises-list"
              itemLabel="exercícios"
              onPageChange={setPage}
              className="mt-6 rounded-lg border border-border"
            />
          </>
        )}
      </section>

      <ExerciseDetailsSheet
        exerciseId={selectedExerciseId}
        open={selectedExerciseId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedExerciseId(null)
        }}
      />
    </>
  )
}
