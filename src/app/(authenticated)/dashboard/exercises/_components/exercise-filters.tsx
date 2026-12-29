"use client"

import { useCallback } from "react"
import { ChevronDown, FilterX, Search } from "lucide-react"
import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import { listExerciseReferences } from "@/services/exercises-service"
import type { ExerciseScope, ExerciseReferenceKind } from "@/types/exercise"

interface Props {
  compact?: boolean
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

function ReferenceFilter({ kind, label, value, scope, ready, onChange, compact }: {
  kind: ExerciseReferenceKind; label: string; value?: string; scope: ExerciseQueryScope; ready: boolean; onChange: Props["onReferenceChange"]; compact?: boolean
}) {
  const loadPage = useCallback(async (page: number, search: string, signal: AbortSignal) => {
    const result = await listExerciseReferences(kind, page, search, signal)
    return { items: result.items.map((item) => ({ value: item.id, label: item.name })), hasMore: result.page * result.pageSize < result.totalCount }
  }, [kind])
  return <div className={`min-w-0 ${compact ? "" : "lg:col-span-2"}`}>
    <label htmlFor={`filter-${kind}`} className="sr-only">Filtrar por {label.toLowerCase()}</label>
    <AsyncPaginatedSelect id={`filter-${kind}`} value={value ?? ""} enabled={ready} size={compact ? "sm" : "default"} onChange={(next) => onChange(kind, next)}
      triggerClassName={compact ? "border-border" : undefined} popupClassName={compact ? "border-border" : undefined}
      queryKey={exerciseKeys.references(scope, kind)} loadPage={loadPage} placeholder={compact ? kind === "equipment" ? "Equip." : label : `${label}...`} emptyOptionLabel={`${label}: todos`}
      emptyResultsLabel="Nenhum resultado encontrado." loadingLabel="Carregando opções..." listAriaLabel={`Filtrar por ${label.toLowerCase()}`}
      searchAriaLabel={`Pesquisar ${label.toLowerCase()}`} searchPlaceholder={`Pesquisar ${label.toLowerCase()}...`} selectedValueFallback={`${label} selecionado`} />
  </div>
}

export function ExerciseFilters(props: Props) {
  if (props.compact) return <section aria-label="Filtros de exercícios" className="flex min-w-0 flex-col gap-3">
    <label className="min-w-0"><span className="sr-only">Buscar exercício por nome</span>
      <Input type="search" maxLength={200} value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Buscar exercício..."
        className="h-8 border-border bg-surface-container px-3 text-xs text-on-surface shadow-none placeholder:text-on-surface-variant" />
    </label>
    <RadioGroup aria-label="Origem dos exercícios" value={props.scope} onValueChange={(value) => { if (value === "all" || value === "catalog" || value === "custom") props.onScopeChange(value) }} className="flex flex-wrap gap-1">
      {([{ value: "all", label: "Todos" }, { value: "catalog", label: "Catálogo" }, { value: "custom", label: "Da academia" }] as const).map((item) => <label key={item.value}
        className={`relative cursor-pointer rounded px-2 py-1.5 text-[11px] font-medium has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary-container ${props.scope === item.value ? "bg-primary-container text-primary-foreground" : "bg-surface-container text-on-surface-variant hover:text-on-surface"}`}>
        <RadioGroupItem value={item.value} variant="card" />{item.label}
      </label>)}
    </RadioGroup>
    <div className="grid min-w-0 grid-cols-3 gap-1.5">
      <ReferenceFilter compact kind="categories" label="Categoria" value={props.categoryId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
      <ReferenceFilter compact kind="muscles" label="Músculo" value={props.muscleId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
      <ReferenceFilter compact kind="equipment" label="Equipamento" value={props.equipmentId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
    </div>
    {props.hasActiveFilters && <Button type="button" size="xs" variant="ghost" className="self-end text-primary-container" onClick={props.onClearFilters}><FilterX />Limpar filtros</Button>}
  </section>
  return <section aria-label="Filtros de exercícios" className="mb-5 space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-3 sm:p-4">
    <div className={`grid grid-cols-1 items-center gap-2.5 ${props.compact ? "" : "sm:grid-cols-2 lg:grid-cols-12"}`}>
      <label className={`relative min-w-0 ${props.compact ? "" : "lg:col-span-4"}`}>
        <span className="sr-only">Buscar exercício por nome</span>
        <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 z-10 size-4 -translate-y-1/2 text-on-surface-variant" />
        <Input type="search" maxLength={200} value={props.search} onChange={(event) => props.onSearchChange(event.target.value)} placeholder="Buscar por nome..."
          className="h-10 border-outline-variant bg-surface-container pr-3 pl-9 text-sm text-on-surface shadow-none placeholder:text-on-surface-variant" />
      </label>
      <div className={`relative min-w-0 ${props.compact ? "" : "lg:col-span-2"}`}>
        <select aria-label="Filtrar por origem" value={props.scope} onChange={(event) => props.onScopeChange(event.target.value as ExerciseScope)}
          className="h-10 w-full appearance-none rounded-md border border-outline-variant bg-surface-container pr-8 pl-3 text-sm text-on-surface outline-none focus-visible:ring-2 focus-visible:ring-primary-container/30">
          <option value="all">Origem: Todos</option><option value="catalog">Catálogo</option><option value="custom">Da academia</option>
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-on-surface-variant" />
      </div>
      <ReferenceFilter compact={props.compact} kind="categories" label="Categoria" value={props.categoryId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
      <ReferenceFilter compact={props.compact} kind="muscles" label="Músculo" value={props.muscleId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
      <ReferenceFilter compact={props.compact} kind="equipment" label="Equipamento" value={props.equipmentId} scope={props.cacheScope} ready={props.ready} onChange={props.onReferenceChange} />
    </div>
    <div className="flex min-h-7 flex-wrap items-center justify-between gap-2 border-t border-border pt-2 text-xs text-on-surface-variant">
      <p role="status">{props.fetching ? "Atualizando resultados..." : props.total === null ? "Contagem indisponível" : `${props.total} ${props.total === 1 ? "exercício encontrado" : "exercícios encontrados"}`}</p>
      {props.hasActiveFilters && <Button type="button" size="xs" variant="ghost" className="text-primary-container" onClick={props.onClearFilters}><FilterX />Limpar filtros</Button>}
    </div>
  </section>
}
