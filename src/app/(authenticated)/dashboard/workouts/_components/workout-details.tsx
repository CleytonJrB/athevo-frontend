"use client"

import { useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, Pencil, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { workoutKeys } from "@/lib/workouts/workout-query-keys"
import { readWorkoutState, workoutDate, workoutDetailHref, workoutEditorHref, workoutLibraryHref, workoutPersonName, workoutUuid } from "@/lib/workouts/workout-navigation"
import { getWorkout, getWorkoutRevision, getWorkoutTemplate } from "@/services/workouts-service"
import type { WorkoutWriteResult } from "@/types/workout"
import { WorkoutActions, WorkoutIconAction, WorkoutTemplateActions, type WorkoutAction } from "./workout-actions"
import { WorkoutPrescription } from "./workout-prescription"
import { WorkoutError, WorkoutGate, WorkoutLoading, WorkoutMessage, WorkoutStatusBadge } from "./workout-state"

const queryOptions = { retry: false as const, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, meta: { skipGlobalErrorToast: true } }
export function WorkoutDetails({ id, template = false }: { id: string; template?: boolean }) {
  const { scopeId } = useWorkoutScope()
  return <WorkoutGate>{!workoutUuid.test(id) ? <WorkoutMessage error title="Conteúdo não encontrado" description="O endereço solicitado não é válido." />
    : template ? <TemplateDetailsBody key={`${scopeId}:${id}`} id={id} /> : <WorkoutDetailsBody key={`${scopeId}:${id}`} id={id} />}</WorkoutGate>
}
function DetailBack({ href, templates = false }: { href: string; templates?: boolean }) {
  return <Button href={href} variant="link" className="h-auto justify-start p-0 text-xs text-on-surface-variant"><ArrowLeft />{templates ? "Voltar para Templates" : "Voltar para Treinos"}</Button>
}
function Datum({ label, value }: { label: string; value: string }) {
  return <div className="min-w-0 text-xs"><dt className="inline text-on-surface-variant">{label}: </dt><dd className="inline break-words">{value}</dd></div>
}
function WorkoutDetailsBody({ id }: { id: string }) {
  const params = useSearchParams()
  const library = readWorkoutState(params)
  const router = useRouter()
  const client = useQueryClient()
  const { scope, ready } = useWorkoutScope()
  const [selectedRevision, setSelectedRevision] = useState("")
  const detail = useQuery({ ...queryOptions, queryKey: workoutKeys.detail(scope, id), queryFn: ({ signal }) => getWorkout(id, signal), enabled: ready })
  const header = detail.data?.revisions.find((r) => r.id === selectedRevision) ?? detail.data?.revisions[0]
  const revision = useQuery({ ...queryOptions, queryKey: workoutKeys.revision(scope, id, header?.id ?? ""),
    queryFn: ({ signal }) => getWorkoutRevision(id, header!.id, signal), enabled: ready && Boolean(header) && !detail.isError && detail.fetchStatus !== "paused" })
  async function reload() { await client.invalidateQueries({ queryKey: workoutKeys.all(scope) }) }
  function done(kind: WorkoutAction, result?: WorkoutWriteResult) {
    if (kind === "revisions" && result) { router.push(workoutEditorHref(library, false, result.id)); return }
    if (kind === "delete-draft" && detail.data?.revisions.length === 1) { router.replace(workoutLibraryHref(library)); return }
    if (result) setSelectedRevision(result.revisionId)
  }
  const data = !detail.isError && detail.fetchStatus !== "paused" ? detail.data : undefined
  const snapshot = !revision.isError && revision.fetchStatus !== "paused" ? revision.data : undefined
  return <div className="mx-auto w-full max-w-7xl space-y-5">
    <DetailBack href={workoutLibraryHref(library)} templates={library.view === "templates"} />
    {detail.isError || detail.fetchStatus === "paused" ? <WorkoutError backHref={workoutLibraryHref(library)} error={detail.error} paused={detail.fetchStatus === "paused"} retrying={detail.isFetching} onRetry={() => void reload()} />
      : detail.isPending ? <WorkoutLoading /> : !data || !header ? <WorkoutMessage error title="Ficha indisponível" description="Não há revisões disponíveis para consulta no seu escopo." /> : <>
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <h1 className="min-w-0 flex-1 break-words text-xl font-semibold">{header.name}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {snapshot && <WorkoutActions detail={data} revision={snapshot} editHref={workoutEditorHref(library, false, id)} disabled={detail.isFetching || revision.isFetching} onDone={done} onVerify={() => void reload()} />}
            <WorkoutIconAction label="Atualizar ficha" disabled={detail.isFetching || revision.isFetching} onClick={() => void reload()}><RefreshCw className={detail.isFetching || revision.isFetching ? "animate-spin" : ""} /></WorkoutIconAction>
          </div>
        </header>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <WorkoutStatusBadge status={header.editorialStatus} validity={header.validity} />
          {data.revisions.length > 1 ? <label className="flex max-w-full flex-wrap items-center gap-2 text-xs text-on-surface-variant" htmlFor="workout-history">Revisões
            <Select items={data.revisions.map((r) => ({ value: r.id, label: `Revisão ${r.number} · ${r.editorialStatus === "Draft" ? "Rascunho" : r.editorialStatus === "Published" ? "Publicado" : "Arquivado"}` }))}
              value={header.id} onValueChange={(value) => { if (value) setSelectedRevision(value) }}>
              <SelectTrigger id="workout-history" className="h-8 w-64 max-w-full border-border text-xs"><SelectValue data-slot="select-value" /></SelectTrigger>
              <SelectContent>{data.revisions.map((r) => <SelectItem key={r.id} value={r.id}>Revisão {r.number} · {r.editorialStatus === "Draft" ? "Rascunho" : r.editorialStatus === "Published" ? "Publicado" : "Arquivado"}</SelectItem>)}</SelectContent>
            </Select>
          </label> : <span className="text-xs text-on-surface-variant">Revisão {header.number}</span>}
        </div>
        {revision.isError || revision.fetchStatus === "paused" ? <WorkoutError backHref={workoutLibraryHref(library)} error={revision.error} paused={revision.fetchStatus === "paused"} retrying={revision.isFetching} onRetry={() => void reload()} />
          : revision.isPending ? <WorkoutLoading /> : snapshot && <>
            <dl className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-2 lg:grid-cols-4">
              <Datum label="Aluno" value={workoutPersonName(snapshot.student)} />
              <Datum label="Professor" value={workoutPersonName(snapshot.revision.responsibleInstructor)} />
              <Datum label="Objetivo" value={`${snapshot.revision.objective || "Não informado"}${snapshot.revision.weeklySessions === null ? "" : ` (${snapshot.revision.weeklySessions}x/sem)`}`} />
              <Datum label="Vigência" value={`${snapshot.revision.startsOn ? workoutDate(snapshot.revision.startsOn) : "Início na publicação"} – ${snapshot.revision.endsOn ? workoutDate(snapshot.revision.endsOn) : "Sem data final"}`} />
            </dl>
            {snapshot.notes && <section className="rounded-lg border border-border bg-surface-container-low p-3 text-xs"><h2 className="mb-1 font-semibold">Observações gerais</h2><p className="whitespace-pre-line break-words text-on-surface-variant">{snapshot.notes}</p></section>}
            {data.version !== snapshot.version && <p role="alert" className="border-l-2 border-red-500 pl-3 text-sm text-red-500">A ficha foi alterada durante a consulta. Atualize os dados antes de realizar uma ação.</p>}
            <WorkoutPrescription key={snapshot.revision.id} divisions={snapshot.divisions} />
          </>}
      </>}
  </div>
}
function TemplateDetailsBody({ id }: { id: string }) {
  const params = useSearchParams()
  const library = { ...readWorkoutState(params), view: "templates" as const }
  const router = useRouter()
  const client = useQueryClient()
  const { scope, ready } = useWorkoutScope()
  const query = useQuery({ ...queryOptions, queryKey: workoutKeys.template(scope, id), queryFn: ({ signal }) => getWorkoutTemplate(id, signal), enabled: ready })
  const model = !query.isError && query.fetchStatus !== "paused" ? query.data : undefined
  function done(kind: WorkoutAction, result?: WorkoutWriteResult) {
    if (kind === "delete-template") router.replace(workoutLibraryHref(library))
    else if (result) router.push(workoutDetailHref(result.id, { ...library, view: "workouts" }))
  }
  function verify(studentId?: string) {
    if (studentId) router.push(workoutLibraryHref({ ...library, view: "workouts", search: "", page: 1, studentTenantUserId: studentId, responsibleInstructorTenantUserId: "", editorialStatus: "Draft", validity: "" }))
    else void client.invalidateQueries({ queryKey: workoutKeys.all(scope) })
  }
  return <div className="mx-auto w-full max-w-7xl space-y-5">
    <DetailBack href={workoutLibraryHref(library)} templates />
    {query.isError || query.fetchStatus === "paused" ? <WorkoutError backHref={workoutLibraryHref(library)} error={query.error} paused={query.fetchStatus === "paused"} retrying={query.isFetching} onRetry={() => void query.refetch()} />
      : query.isPending ? <WorkoutLoading /> : model && <>
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <div className="min-w-0 flex-1"><h1 className="break-words text-xl font-semibold">{model.name}</h1><p className="mt-1 text-xs text-on-surface-variant">Template compartilhado na academia</p></div>
          <div className="flex items-center gap-2">
            {model.capabilities.canEdit && <Button href={workoutEditorHref(library, true, id)}><Pencil />Editar Template</Button>}
            <WorkoutIconAction label="Atualizar Template" disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></WorkoutIconAction>
          </div>
        </header>
        <dl className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-3">
          <Datum label="Objetivo" value={model.objective || "Não informado"} /><Datum label="Frequência sugerida" value={model.weeklySessions === null ? "Não informada" : `${model.weeklySessions} sessões por semana`} />
          <Datum label="Divisões" value={String(model.divisions.length)} />
        </dl>
        {model.notes && <section className="rounded-lg border border-border bg-surface-container-low p-3 text-xs"><h2 className="mb-1 font-semibold">Observações gerais</h2><p className="whitespace-pre-line break-words text-on-surface-variant">{model.notes}</p></section>}
        <WorkoutTemplateActions model={model} disabled={query.isFetching} onDone={done} onVerify={verify} />
        <WorkoutPrescription divisions={model.divisions} />
      </>}
  </div>
}
