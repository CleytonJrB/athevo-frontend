"use client"

import { useCallback } from "react"
import { ChevronDown, FilterX, Search } from "lucide-react"
import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import { listExerciseReferences } from "@/services/exercises-service"
import type { ExerciseScope, ExerciseReferenceKind } from "@/types/exercise"

interface Props {
  search: string
  scope: ExerciseScope
  cacheScope: ExerciseQueryScope
  ready: boolean
  categoryId?: string
  muscleId?: string
  equipmentId?: string
  total: number | null
  fetching: boolean
  hasActiveFilters: boolean
  onSearchChange: (search: string) => void
  onScopeChange: (scope: ExerciseScope) => void
  onReferenceChange: (kind: ExerciseReferenceKind, value: string) => void
  onClearFilters: () => void
}

function ReferenceFilter({ kind, label, value, scope, ready, onChange }: {
  kind: ExerciseReferenceKind; label: string; value?: string; scope: ExerciseQueryScope; ready: boolean; onChange: Props["onReferenceChange"]
}) {
  const loadPage = useCallback(async (page: number, search: string, signal: AbortSignal) => {
    const result = await listExerciseReferences(kind, page, search, signal)
    return { items: result.items.map((item) => ({ value: item.id, label: item.name })), hasMore: result.page * result.pageSize < result.totalCount }
  }, [kind])
  return <div className="min-w-0 lg:col-span-2">
    <label htmlFor={`filter-${kind}`} className="sr-only">Filtrar por {label.toLowerCase()}</label>
    <AsyncPaginatedSelect id={`filter-${kind}`} value={value ?? ""} enabled={ready} onChange={(next) => onChange(kind, next)}
      queryKey={exerciseKeys.references(scope, kind)} loadPage={loadPage} placeholder={`${label}...`} emptyOptionLabel={`${label}: todos`}
      emptyResultsLabel="Nenhum resultado encontrado." loadingLabel="Carregando opções..." listAriaLabel={`Filtrar por ${label.toLowerCase()}`}
      searchAriaLabel={`Pesquisar ${label.toLowerCase()}`} searchPlaceholder={`Pesquisar ${label.toLowerCase()}...`} selectedValueFallback={`${label} selecionado`} />
  </div>
}

export function ExerciseFilters(props: Props) {
  return <section aria-label="Filtros de exercícios" className="mb-5 space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-3 sm:p-4">
    <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-2 lg:grid-cols-12">
      <label className="relative min-w-0 lg:col-span-4">
        <span className="sr-only">Buscar exercício por nome</span>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-on-surface-variant" />
        <Input type="search" maxLength={200} value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Buscar por nome..."
          className="h-10 border-outline-variant bg-surface-container pr-3 pl-9 text-sm text-on-surface shadow-none placeholder:text-on-surface-variant" />
      </label>
      <div className="relative min-w-0 lg:col-span-2">
        <select aria-label="Filtrar por origem" value={props.scope} onChange={(event) => props.onScopeChange(event.target.value as ExerciseScope)}
          className="h-10 w-full appearance-none rounded-md border border-outline-variant bg-surface-container pr-8 pl-3 text-sm text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary-container/30">
          <option value="all">Origem: Todos</option><option value="catalog">Catálogo</option><option value="custom">Da academia</option>
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-on-surface-variant" />
      </div>
      <ReferenceFilter kind="categories" label="Categoria" value={props.categoryId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
      <ReferenceFilter kind="muscles" label="Músculo" value={props.muscleId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
      <ReferenceFilter kind="equipment" label="Equipamento" value={props.equipmentId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
    </div>
    <div className="flex min-h-7 flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-on-surface-variant">
      <p role="status">{props.fetching ? "Atualizando resultados..." : props.total === null ? "Contagem indisponível" : `${props.total} ${props.total === 1 ? "exercício encontrado" : "exercícios encontrados"}`}</p>
      {props.hasActiveFilters && <Button type="button" size="xs" variant="ghost" className="text-primary-container" onClick={props.onClearFilters}><FilterX />Limpar filtros</Button>}
    </div>
  </section>
}
