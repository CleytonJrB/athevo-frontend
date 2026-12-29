"use client"

import { useState } from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useRouter, useSearchParams } from "next/navigation"
import { ArrowLeft, Dumbbell, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/ui/data-pagination"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { TenantRole } from "@/lib/tenant-role"
import { workoutKeys } from "@/lib/workouts/workout-query-keys"
import { workoutDate, workoutPersonName, workoutUuid } from "@/lib/workouts/workout-navigation"
import { getMyWorkoutRevision, listMyWorkouts } from "@/services/workouts-service"
import type { WorkoutRevision } from "@/types/workout"
import { WorkoutPrescription } from "./workout-prescription"
import { WorkoutError, WorkoutGate, WorkoutLoading, WorkoutMessage } from "./workout-state"

const options = { retry: false as const, staleTime: 0, gcTime: 0, refetchOnWindowFocus: true, refetchOnReconnect: true, meta: { skipGlobalErrorToast: true } }
function versionLabel(item: { editorialStatus: string; validity: string | null }) {
  return item.editorialStatus === "Archived" ? "Arquivado" : item.validity === "Current" ? "Vigente" : "Expirado"
}
function listHref(page: number, revisionId?: string) {
  const params = new URLSearchParams()
  if (page > 1) params.set("page", String(page))
  if (revisionId) params.set("revisionId", revisionId)
  return `/dashboard/workouts${params.size ? `?${params}` : ""}`
}

export function MyWorkouts({ id }: { id?: string }) {
  const { scopeId } = useWorkoutScope()
  return <WorkoutGate ownStudent><MyWorkoutsBody key={`${scopeId}:${id ?? "list"}`} id={id} /></WorkoutGate>
}
function MyWorkoutsBody({ id }: { id?: string }) {
  const params = useSearchParams()
  const router = useRouter()
  const client = useQueryClient()
  const { scope, authenticated } = useWorkoutScope()
  const ready = authenticated && scope.role === TenantRole.Student
  const requestedPage = Number(params.get("page"))
  const page = Number.isSafeInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1
  const revisionId = params.get("revisionId") ?? ""
  const [selected, setSelected] = useState("")
  const query = useQuery({ ...options, queryKey: workoutKeys.ownList(scope, page), queryFn: ({ signal }) => listMyWorkouts(page, signal), enabled: ready && !id })
  const items = !query.isError && query.fetchStatus !== "paused" ? query.data?.items : undefined
  const active = items?.find(item => item.revisionId === (selected || revisionId))
    ?? items?.find(item => item.editorialStatus === "Published" && item.validity === "Current") ?? items?.[0]
  const validAddress = !id || workoutUuid.test(id) && workoutUuid.test(revisionId)
  const back = listHref(page, validAddress ? revisionId : undefined)
  function changePage(next: number) { setSelected(""); router.replace(listHref(next), { scroll: false }) }

  return <div className="mx-auto w-full max-w-7xl space-y-5">
    {id && <Button href={back} variant="link" className="h-auto justify-start p-0 text-xs text-on-surface-variant"><ArrowLeft />Voltar para Meus Treinos</Button>}
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
      <h1 className="min-w-0 break-words text-xl font-semibold">Meus Treinos</h1>
      {!id && <Button type="button" variant="outline" size="icon" aria-label="Atualizar meus treinos" title="Atualizar meus treinos" disabled={query.isFetching || query.fetchStatus === "paused"}
        onClick={() => void client.invalidateQueries({ queryKey: [...workoutKeys.all(scope), "own"] })}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button>}
    </header>
    {!validAddress ? <WorkoutMessage error title="Treino não encontrado" description="O endereço deste treino está incompleto ou não é válido."><Button href={back}>Voltar para Meus Treinos</Button></WorkoutMessage>
      : id ? <MyWorkoutSnapshot key={`${id}:${revisionId}`} id={id} revisionId={revisionId} page={page} standalone />
        : query.isError || query.fetchStatus === "paused" ? <WorkoutError resource="own" error={query.error} paused={query.fetchStatus === "paused"} retrying={query.isFetching} onRetry={() => void query.refetch()} />
          : query.isPending ? <WorkoutLoading />
            : !items?.length ? <WorkoutMessage icon={Dumbbell} title={page > 1 ? "Nenhum treino nesta página" : "Nenhum treino publicado"}
              description={page > 1 ? "Volte à primeira página para consultar seus treinos." : "Seu professor ainda não publicou uma ficha de treino para você nesta academia."}>
              {page > 1 && <Button type="button" onClick={() => changePage(1)}>Primeira página</Button>}
            </WorkoutMessage> : <>
              <div role="group" aria-label="Fichas e histórico publicado" className="flex min-w-0 flex-wrap gap-2">
                {items.map(item => <Button key={item.revisionId} type="button" variant="outline" aria-pressed={active?.revisionId === item.revisionId}
                  onClick={() => setSelected(item.revisionId)}
                  className={`h-auto min-w-0 max-w-full justify-start whitespace-normal break-words py-2 text-left text-xs ${active?.revisionId === item.revisionId ? "border-primary-container bg-surface-container-high text-primary-container" : "border-border bg-surface text-on-surface-variant"}`}>
                  {item.name} · Revisão {item.revisionNumber} · {versionLabel(item)}
                </Button>)}
              </div>
              <DataPagination compact page={page} pageSize={10} total={query.data.totalCount} itemLabel="versões publicadas" onPageChange={changePage} className="border-0 bg-transparent px-0 sm:px-0" />
              {active && <MyWorkoutSnapshot key={active.revisionId} id={active.id} revisionId={active.revisionId} page={page} />}
            </>}
  </div>
}
function MyWorkoutSnapshot({ id, revisionId, page, standalone = false }: { id: string; revisionId: string; page: number; standalone?: boolean }) {
  const { scope, authenticated } = useWorkoutScope()
  const query = useQuery({ ...options, queryKey: workoutKeys.ownRevision(scope, id, revisionId),
    queryFn: ({ signal }) => getMyWorkoutRevision(id, revisionId, signal), enabled: authenticated && scope.role === TenantRole.Student })
  return <div className="min-w-0 space-y-4">
    {standalone && <div className="flex justify-end"><Button type="button" variant="outline" size="icon" aria-label="Atualizar treino" title="Atualizar treino"
      disabled={query.isFetching || query.fetchStatus === "paused"} onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></div>}
    {query.isError || query.fetchStatus === "paused" ? <WorkoutError resource="own-detail" error={query.error} paused={query.fetchStatus === "paused"} retrying={query.isFetching} onRetry={() => void query.refetch()} />
      : query.isPending ? <WorkoutLoading /> : <MyWorkoutContent snapshot={query.data} page={page} standalone={standalone} />}
  </div>
}
function MyWorkoutContent({ snapshot, page, standalone }: { snapshot: WorkoutRevision; page: number; standalone: boolean }) {
  const [divisionId, setDivisionId] = useState("")
  const division = snapshot.divisions.find(item => item.id === divisionId) ?? snapshot.divisions[0]
  const revision = snapshot.revision
  if (revision.editorialStatus === "Draft") return <WorkoutMessage error title="Treino indisponível" description="Esta ficha ainda não está disponível para consulta." />
  return <div className="min-w-0 space-y-4">
    <section className="space-y-3 border-b border-border pb-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 className="min-w-0 flex-1 break-words text-lg font-semibold">{revision.name}</h2>
        <span className={`rounded border px-2 py-1 text-xs ${versionLabel(revision) === "Vigente" ? "border-success/30 bg-success/10 text-success" : "border-border bg-surface-container text-on-surface-variant"}`}>{versionLabel(revision)}</span>
      </div>
      <dl className="grid min-w-0 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
        <div className="min-w-0"><dt className="text-on-surface-variant">Professor responsável</dt><dd className="mt-1 break-words">{workoutPersonName(revision.responsibleInstructor)}</dd></div>
        <div className="min-w-0"><dt className="text-on-surface-variant">Objetivo</dt><dd className="mt-1 break-words">{revision.objective || "Não informado"}</dd></div>
        <div><dt className="text-on-surface-variant">Frequência semanal</dt><dd className="mt-1">{revision.weeklySessions === null ? "Não informada" : `${revision.weeklySessions} sessões`}</dd></div>
        <div className="min-w-0"><dt className="text-on-surface-variant">Vigência</dt><dd className="mt-1 break-words">{workoutDate(revision.startsOn)} – {revision.endsOn ? workoutDate(revision.endsOn) : "Sem data final"}</dd></div>
      </dl>
      {snapshot.notes && <p className="whitespace-pre-line break-words text-xs text-on-surface-variant">{snapshot.notes}</p>}
      {!standalone && <Button href={`/dashboard/workouts/${snapshot.workoutId}?revisionId=${revision.id}&page=${page}`} variant="link" className="h-auto max-w-full whitespace-normal p-0 text-xs">Abrir esta versão</Button>}
    </section>
    {snapshot.divisions.length > 0 && <div role="group" aria-label="Divisões do treino" className="flex min-w-0 flex-wrap gap-2">
      {snapshot.divisions.map(item => <Button key={item.id} type="button" variant={division?.id === item.id ? "default" : "outline"} aria-pressed={division?.id === item.id}
        onClick={() => setDivisionId(item.id)} className="h-auto min-w-0 max-w-full whitespace-normal break-words py-2 text-xs">{item.name}</Button>)}
    </div>}
    <WorkoutPrescription key={division?.id ?? revision.id} ownStudent divisions={division ? [division] : []} />
  </div>
}
