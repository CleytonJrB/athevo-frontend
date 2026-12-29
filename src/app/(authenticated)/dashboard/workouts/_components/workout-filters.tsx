"use client"

import { Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { TenantRole } from "@/lib/tenant-role"
import type { WorkoutLibraryState } from "@/lib/workouts/workout-navigation"
import { workoutKeys, type WorkoutScope } from "@/lib/workouts/workout-query-keys"
import { listTrainers } from "@/services/trainers-service"
import { WorkoutStudentSelect } from "./workout-student-select"

const statusOptions = [{ value: "", label: "Todas as situações" }, { value: "Draft", label: "Rascunho" }, { value: "Published", label: "Publicado" }, { value: "Archived", label: "Arquivado" }]
const validityOptions = [{ value: "", label: "Todas as vigências" }, { value: "Current", label: "No período de vigência" }, { value: "Expired", label: "Expirado" }]

export function WorkoutFilters({ state, onChange, scope, busy, total }: {
  state: WorkoutLibraryState; onChange: (value: Partial<WorkoutLibraryState>) => void; scope: WorkoutScope; busy: boolean; total: number | null
}) {
  const templates = state.view === "templates"
  const filtered = templates ? Boolean(state.templateSearch) : Boolean(state.search || state.studentTenantUserId || state.responsibleInstructorTenantUserId || state.editorialStatus || state.validity)
  const managers = scope.role === TenantRole.Owner || scope.role === TenantRole.Administrator || scope.role === TenantRole.Manager
  return <section aria-label={templates ? "Filtros de Templates" : "Filtros de treinos"} className="rounded-lg border border-border bg-surface p-4">
    <div className={`grid items-end gap-3 ${templates ? "grid-cols-1" : `sm:grid-cols-2 xl:grid-cols-3 ${managers ? "2xl:grid-cols-5" : "2xl:grid-cols-4"}`}`}>
      <label className={`flex min-w-0 flex-col gap-1.5 text-xs text-on-surface-variant ${templates ? "max-w-sm" : ""}`} htmlFor="workout-search">
        <span>{templates ? "Buscar Template" : "Buscar ficha ou aluno"}</span>
        <div className="relative"><Search aria-hidden="true" className="pointer-events-none absolute top-3 left-3 size-4" />
          <Input id="workout-search" type="search" maxLength={200} value={templates ? state.templateSearch : state.search}
            placeholder={templates ? "Nome do Template..." : "Nome da ficha ou aluno..."}
            onChange={(e) => onChange(templates ? { templateSearch: e.target.value, templatePage: 1 } : { search: e.target.value, page: 1 })}
            className="h-10 border-border bg-surface-container pl-9 text-on-surface placeholder:text-on-surface-variant" />
        </div>
      </label>
      {!templates && <>
        <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="workout-student-filter" className="block text-xs text-on-surface-variant">Aluno</label>
          <WorkoutStudentSelect id="workout-student-filter" scope={scope} value={state.studentTenantUserId} onChange={(value) => onChange({ studentTenantUserId: value, page: 1 })} allowAll />
        </div>
        {managers && <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="workout-instructor-filter" className="block text-xs text-on-surface-variant">Professor responsável</label>
          <AsyncPaginatedSelect id="workout-instructor-filter" value={state.responsibleInstructorTenantUserId}
            triggerClassName="border-border" popupClassName="border-border"
            onChange={(value) => onChange({ responsibleInstructorTenantUserId: value, page: 1 })}
            queryKey={[...workoutKeys.all(scope), "instructor-filter"]} emptyOptionLabel="Todos os professores" placeholder="Todos os professores"
            selectedValueFallback="Professor selecionado" emptyResultsLabel="Nenhum professor encontrado." listAriaLabel="Professores"
            searchAriaLabel="Buscar professor" searchPlaceholder="Buscar por nome..." loadingLabel="Carregando professores..."
            loadPage={async (page, search, signal) => { const result = await listTrainers({ page, pageSize: 10, search: search || undefined }, signal)
              return { items: result.items.map((t) => ({ value: t.tenantUserId, label: t.name })), hasMore: page * result.pageSize < result.totalCount } }} />
        </div>}
        <label className="flex min-w-0 flex-col gap-1.5 text-xs text-on-surface-variant" htmlFor="workout-status"><span>Situação</span>
          <Select items={statusOptions} value={state.editorialStatus} onValueChange={(value) => onChange({ editorialStatus: (value ?? "") as WorkoutLibraryState["editorialStatus"], page: 1 })}>
            <SelectTrigger id="workout-status" className="border-border"><SelectValue data-slot="select-value" /></SelectTrigger>
            <SelectContent className="border-border">{statusOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
          </Select>
        </label>
        <label className="flex min-w-0 flex-col gap-1.5 text-xs text-on-surface-variant" htmlFor="workout-validity"><span>Vigência</span>
          <Select items={validityOptions} value={state.validity} onValueChange={(value) => onChange({ validity: (value ?? "") as WorkoutLibraryState["validity"], page: 1 })}>
            <SelectTrigger id="workout-validity" className="border-border"><SelectValue data-slot="select-value" /></SelectTrigger>
            <SelectContent className="border-border">{validityOptions.map((option) => <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
          </Select>
        </label>
      </>}
    </div>
    <div className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-on-surface-variant">
      <p role="status">{busy ? "Atualizando consulta..." : total === null ? "Contagem indisponível" : templates ? `${total} ${total === 1 ? "Template encontrado" : "Templates encontrados"}` : `${total} ${total === 1 ? "ficha encontrada" : "fichas encontradas"}`}</p>
      {filtered && <Button type="button" variant="ghost" size="sm" onClick={() => onChange(templates ? { templateSearch: "", templatePage: 1 }
        : { search: "", page: 1, studentTenantUserId: "", responsibleInstructorTenantUserId: "", editorialStatus: "", validity: "" })}><X />Limpar filtros</Button>}
    </div>
  </section>
}
