"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { keepPreviousData, useQuery } from "@tanstack/react-query"
import { ArrowRight, ClipboardList, Dumbbell, Layers, SearchX, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/ui/data-pagination"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { workoutKeys } from "@/lib/workouts/workout-query-keys"
import { readWorkoutState, workoutDate, workoutDetailHref, workoutLibraryHref, workoutPersonName, type WorkoutLibraryState } from "@/lib/workouts/workout-navigation"
import { listWorkouts, listWorkoutTemplates } from "@/services/workouts-service"
import { WorkoutFilters } from "./workout-filters"
import { WorkoutError, WorkoutGate, WorkoutLoading, WorkoutMessage, WorkoutStatusBadge } from "./workout-state"

export function WorkoutLibrary() {
  const { scopeId } = useWorkoutScope()
  const params = useSearchParams()
  return <WorkoutGate><WorkoutLibraryBody key={`${scopeId}:${params.get("view") === "templates" ? "templates" : "workouts"}`} /></WorkoutGate>
}
function WorkoutLibraryBody() {
  const params = useSearchParams()
  const { scope, ready } = useWorkoutScope()
  const [state, setState] = useState(() => readWorkoutState(params))
  const templates = state.view === "templates"
  const search = templates ? state.templateSearch : state.search
  const [debouncedSearch, setDebouncedSearch] = useState(search.trim())
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300)
    return () => window.clearTimeout(timer)
  }, [search])
  useEffect(() => { window.history.replaceState(window.history.state, "", workoutLibraryHref(state)) }, [state])
  const filters = { page: state.page, pageSize: 10, search: debouncedSearch || undefined,
    studentTenantUserId: state.studentTenantUserId || undefined, responsibleInstructorTenantUserId: state.responsibleInstructorTenantUserId || undefined,
    editorialStatus: state.editorialStatus || undefined, validity: state.validity || undefined }
  const templateFilters = { page: state.templatePage, pageSize: 10, search: debouncedSearch || undefined }
  const options = { retry: false as const, gcTime: 0, placeholderData: keepPreviousData, meta: { skipGlobalErrorToast: true } }
  const workouts = useQuery({ ...options, queryKey: workoutKeys.list(scope, filters), queryFn: ({ signal }) => listWorkouts(filters, signal), enabled: ready && !templates })
  const models = useQuery({ ...options, queryKey: workoutKeys.templates(scope, templateFilters), queryFn: ({ signal }) => listWorkoutTemplates(templateFilters, signal), enabled: ready && templates })
  const active = templates ? models : workouts
  const data = active.data
  const page = templates ? state.templatePage : state.page
  const total = data?.totalCount ?? 0
  const paused = active.fetchStatus === "paused"
  const busy = active.isFetching || search.trim() !== debouncedSearch
  const unavailable = paused || active.isError
  const filtered = templates ? Boolean(state.templateSearch) : Boolean(state.search || state.studentTenantUserId || state.responsibleInstructorTenantUserId || state.editorialStatus || state.validity)
  function change(patch: Partial<WorkoutLibraryState>) { setState((old) => ({ ...old, ...patch })) }
  useEffect(() => {
    if (!data || active.isPlaceholderData || unavailable) return
    const lastPage = Math.max(1, Math.ceil(data.totalCount / 10))
    if (page <= lastPage) return
    const timer = window.setTimeout(() => setState((old) => ({ ...old, ...(templates ? { templatePage: lastPage } : { page: lastPage }) })), 0)
    return () => window.clearTimeout(timer)
  }, [data, active.isPlaceholderData, unavailable, page, templates])

  return <div className="mx-auto w-full max-w-7xl space-y-5">
    <nav aria-label="Treinos e Templates" className="flex gap-1 border-b border-border text-sm">
      {(["workouts", "templates"] as const).map((view) => <Link key={view} href={workoutLibraryHref({ ...state, view })} scroll={false} aria-current={state.view === view ? "page" : undefined}
        className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-container ${state.view === view ? "border-primary-container text-primary-container" : "border-transparent text-on-surface-variant hover:text-on-surface"}`}>
        {view === "templates" ? <Layers className="size-4" /> : <ClipboardList className="size-4" />}{view === "templates" ? "Templates" : "Treinos"}
      </Link>)}
    </nav>
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-5">
      <div><h1 className="text-2xl font-semibold">{templates ? "Templates" : "Treinos"}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{templates ? "Modelos reutilizáveis da academia para criar fichas de treino." : "Gerencie fichas, divisões e prescrições dos alunos."}</p></div>
    </header>
    <WorkoutFilters state={state} scope={scope} onChange={change} total={unavailable || !data ? null : total} busy={busy} />
    <section id="workouts-list" aria-busy={busy}>
      {unavailable ? <WorkoutError resource={templates ? "templates" : "workouts"} error={active.error} paused={paused} onRetry={() => void active.refetch()} retrying={active.isFetching} />
        : active.isPending ? <WorkoutLoading variant={templates ? "templates" : "list"} />
        : total === 0 ? <WorkoutMessage icon={filtered ? SearchX : templates ? Layers : Dumbbell} title={filtered ? "Nenhum resultado encontrado" : templates ? "Nenhum Template encontrado" : "Nenhum treino cadastrado"}
          description={filtered ? "Tente ajustar ou limpar os filtros aplicados." : templates ? "Os modelos da academia aparecerão aqui quando estiverem cadastrados." : "As fichas de treino cadastradas no seu escopo aparecerão aqui."}>
          {filtered && <Button type="button" onClick={() => change(templates ? { templateSearch: "", templatePage: 1 } : { search: "", page: 1, studentTenantUserId: "", responsibleInstructorTenantUserId: "", editorialStatus: "", validity: "" })}><X />Limpar filtros</Button>}
        </WorkoutMessage>
        : <>
          {templates ? <div className="grid gap-4 md:grid-cols-2">
            {models.data?.items.map((model) => <article key={model.id} className="flex min-w-0 flex-col gap-4 rounded-lg border border-border bg-surface p-5">
              <div className="flex items-start justify-between gap-3"><h2 className="min-w-0 break-words font-semibold">{model.name}</h2><Layers aria-hidden="true" className="size-5 shrink-0 text-primary-container" /></div>
              <p className="whitespace-pre-line break-words text-sm text-on-surface-variant">{model.objective || "Objetivo não informado"}</p>
              <p className="text-xs text-on-surface-variant">{model.weeklySessions === null ? "Frequência não informada" : `${model.weeklySessions} sessões por semana`} · Compartilhado na academia</p>
              <div className="mt-auto flex justify-end border-t border-border pt-3"><Button href={workoutDetailHref(model.id, state, true)} variant="outline">Ver Template<ArrowRight /></Button></div>
            </article>)}
          </div> : <>
            <div className="hidden overflow-x-auto border-y border-border md:block"><table className="w-full min-w-200 text-left text-sm">
              <thead className="bg-surface-container-low text-xs text-on-surface-variant"><tr>{["Nome da ficha", "Aluno", "Professor", "Situação", "Vigência", ""].map((title, i) => <th key={i} scope="col" className="px-4 py-3 font-medium">{title || <span className="sr-only">Detalhes</span>}</th>)}</tr></thead>
              <tbody className="divide-y divide-border">{workouts.data?.items.map((w) => <tr key={w.id} className="bg-surface hover:bg-surface-container-low">
                <td className="max-w-64 break-words px-4 py-4 font-medium">{w.name}<span className="mt-1 block text-xs font-normal text-on-surface-variant">Revisão {w.revisionNumber}</span></td>
                <td className="max-w-52 break-words px-4 py-4">{workoutPersonName(w.student)}</td><td className="max-w-52 break-words px-4 py-4 text-on-surface-variant">{workoutPersonName(w.responsibleInstructor)}</td>
                <td className="px-4 py-4"><WorkoutStatusBadge status={w.editorialStatus} validity={w.validity} /></td>
                <td className="px-4 py-4 text-xs text-on-surface-variant">{w.startsOn ? `${workoutDate(w.startsOn)} até ${w.endsOn ? workoutDate(w.endsOn) : "sem data final"}` : "Início na publicação"}</td>
                <td className="px-4 py-4"><Button href={workoutDetailHref(w.id, state)} variant="ghost" aria-label={`Ver ficha ${w.name}`}>Ver ficha<ArrowRight /></Button></td>
              </tr>)}</tbody>
            </table></div>
            <div className="space-y-3 md:hidden">{workouts.data?.items.map((w) => <article key={w.id} className="space-y-3 rounded-lg border border-border bg-surface p-4">
              <h2 className="break-words font-semibold">{w.name}</h2><WorkoutStatusBadge status={w.editorialStatus} validity={w.validity} />
              <p className="break-words text-sm">{workoutPersonName(w.student)}</p><p className="break-words text-xs text-on-surface-variant">{workoutPersonName(w.responsibleInstructor)} · Revisão {w.revisionNumber}</p>
              <p className="text-xs text-on-surface-variant">{w.startsOn ? `${workoutDate(w.startsOn)} até ${w.endsOn ? workoutDate(w.endsOn) : "sem data final"}` : "Início na publicação"}</p>
              <div className="flex justify-end border-t border-border pt-3"><Button href={workoutDetailHref(w.id, state)} variant="outline">Ver ficha<ArrowRight /></Button></div>
            </article>)}</div>
          </>}
          <DataPagination page={page} pageSize={10} total={total} anchorId="workouts-list" itemLabel={templates ? "Templates" : "fichas"}
            onPageChange={(next) => change(templates ? { templatePage: next } : { page: next })} className="mt-4" />
        </>}
    </section>
  </div>
}
