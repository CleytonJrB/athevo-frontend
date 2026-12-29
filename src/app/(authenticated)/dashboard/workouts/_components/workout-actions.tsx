"use client"

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react"
import { useRouter } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Archive, CheckCircle2, CopyPlus, Eye, FilePlus2, Loader2, Pencil, RefreshCw, Trash2, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { workoutKeys } from "@/lib/workouts/workout-query-keys"
import { workoutDate, workoutDetailHref, workoutEditorHref, workoutPersonName, type WorkoutLibraryState } from "@/lib/workouts/workout-navigation"
import { appToast } from "@/lib/toast"
import { deleteWorkoutDraft, deleteWorkoutTemplate, getWorkout, getWorkoutRevision, instantiateWorkoutTemplate, listWorkouts,
  workoutTransition, WorkoutServiceError } from "@/services/workouts-service"
import type { WorkoutDetail, WorkoutListItem, WorkoutRevision, WorkoutTemplateListItem, WorkoutWriteResult } from "@/types/workout"
import { WorkoutStudentSelect } from "./workout-student-select"
import { WorkoutIconButton } from "./workout-form-fields"

export type WorkoutAction = "publish" | "archive" | "revisions" | "delete-draft" | "delete-template" | "instantiate"
const labels: Record<WorkoutAction, string> = { publish: "Publicar treino", archive: "Arquivar treino publicado", revisions: "Preparar revisão",
  "delete-draft": "Excluir rascunho", "delete-template": "Excluir Template", instantiate: "Criar rascunho a partir do Template" }
export function pendingDescription(paths: string[]) {
  const labels = paths.map((path) => path === "objective" ? "Objetivo não informado" : path === "weeklySessions" ? "Frequência não informada"
    : path === "studentTenantUserId" ? "Cadastro do aluno inativo" : path === "responsibleInstructorTenantUserId" ? "Professor principal indisponível"
    : path.endsWith("exerciseId") ? "Exercício indisponível" : "Divisões ou prescrições incompletas")
  return [...new Set(labels)].join(". ") + "."
}
function publicationSummary(snapshot: WorkoutRevision) {
  return { student: workoutPersonName(snapshot.student), instructor: workoutPersonName(snapshot.revision.responsibleInstructor),
    startsOn: snapshot.revision.startsOn, endsOn: snapshot.revision.endsOn }
}
interface Target { kind: WorkoutAction; id: string; version: string; name: string; studentId?: string; publication?: ReturnType<typeof publicationSummary> }
interface Callbacks { disabled: boolean; onDone: (kind: WorkoutAction, result?: WorkoutWriteResult) => void; onVerify: (studentId?: string) => void }

function describeWorkoutAction(target: Pick<Target, "kind" | "name" | "publication">) {
  switch (target.kind) {
    case "delete-draft": return `Deseja excluir o rascunho “${target.name}”${target.publication ? ` do aluno ${target.publication.student}` : ""}? Somente o rascunho será excluído; as revisões publicadas e seu histórico serão preservados. Esta ação não pode ser desfeita nesta tela.`
    case "delete-template": return `Deseja excluir o Template “${target.name}”? As fichas já criadas a partir dele não serão alteradas. A exclusão do modelo não pode ser desfeita nesta tela.`
    case "archive": return `Ao arquivar “${target.name}”, o aluno deixará de vê-lo como treino ativo. A prescrição e todo o histórico serão preservados.`
    case "revisions": return "Uma nova revisão em rascunho será preparada a partir da última publicação. A versão publicada não será alterada."
    case "instantiate": return "Uma cópia independente será criada em rascunho para o aluno selecionado, sem cargas individuais e sem publicação automática."
    case "publish": return "Ao publicar, o aluno terá acesso imediato a esta ficha em Meus Treinos."
  }
}

function WorkoutConfirmationHeader({ name, title = "Publicar treino", description = "Ao publicar, o aluno terá acesso imediato a esta ficha em Meus Treinos.", children }: {
  name: string; title?: string; description?: string; children?: ReactNode
}) {
  return <DialogHeader className="flex-row items-start gap-3 border-0 p-0 pr-0">
    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-surface-container text-primary-container"><TriangleAlert aria-hidden="true" className="size-5" /></div>
    <div className="min-w-0 flex-1">
      <DialogTitle>{title}</DialogTitle>
      <DialogDescription className="mt-1 break-words"><span className="sr-only">{name}. </span>{description}</DialogDescription>
      {children}
    </div>
  </DialogHeader>
}

export function WorkoutIconAction(props: Omit<ComponentProps<typeof WorkoutIconButton>, "size">) {
  return <WorkoutIconButton {...props} size="icon" />
}

export function WorkoutActions({ detail, revision, editHref, ...callbacks }: { detail: WorkoutDetail; revision: WorkoutRevision; editHref?: string } & Callbacks) {
  const [target, setTarget] = useState<Target | null>(null)
  const hasDraft = detail.revisions.some((r) => r.editorialStatus === "Draft")
  const draft = revision.revision.editorialStatus === "Draft"
  const disabled = callbacks.disabled || !detail.version || revision.version !== detail.version
  function select(kind: WorkoutAction) { if (detail.version) setTarget({ kind, id: detail.id, version: detail.version, name: revision.revision.name, studentId: detail.student.tenantUserId, publication: publicationSummary(revision) }) }
  return <>
    <div className="flex flex-wrap items-center gap-1.5">
      {draft && revision.capabilities.canEdit && editHref && !disabled && <Button href={editHref}><Pencil />Editar ficha</Button>}
      {detail.capabilities.canPrepareRevision && <Button type="button" disabled={disabled} onClick={() => select("revisions")}><FilePlus2 />Preparar revisão</Button>}
      {draft && revision.capabilities.canEdit && <WorkoutIconAction label="Publicar rascunho" disabled={disabled} onClick={() => select("publish")}><CheckCircle2 /></WorkoutIconAction>}
      {revision.revision.editorialStatus === "Published" && !hasDraft && <WorkoutIconAction label="Arquivar ficha" disabled={disabled} onClick={() => select("archive")}><Archive /></WorkoutIconAction>}
      {draft && revision.capabilities.canDelete && detail.capabilities.canDelete && <WorkoutIconAction label="Excluir rascunho" destructive disabled={disabled} onClick={() => select("delete-draft")}><Trash2 /></WorkoutIconAction>}
    </div>
    {target && <WorkoutActionDialog target={target} onClose={() => setTarget(null)} {...callbacks} />}
  </>
}

export function WorkoutListActions({ workout, library, disabled }: { workout: WorkoutListItem; library: WorkoutLibraryState; disabled: boolean }) {
  const [action, setAction] = useState<WorkoutAction | null>(null)
  return <>
    <div className="flex items-center gap-1">
      <WorkoutIconAction href={workoutDetailHref(workout.id, library)} label={`Ver ficha ${workout.name}`}><Eye /></WorkoutIconAction>
      {workout.editorialStatus === "Draft" && workout.capabilities.canEdit && <WorkoutIconAction href={workoutEditorHref(library, false, workout.id)} label="Editar rascunho"><Pencil /></WorkoutIconAction>}
      {workout.editorialStatus === "Published" && workout.capabilities.canPrepareRevision && <WorkoutIconAction label="Preparar revisão" disabled={disabled} onClick={() => setAction("revisions")}><Pencil /></WorkoutIconAction>}
      {workout.editorialStatus === "Draft" && workout.capabilities.canEdit && <WorkoutIconAction label="Publicar rascunho" disabled={disabled} onClick={() => setAction("publish")}><CheckCircle2 /></WorkoutIconAction>}
      {workout.editorialStatus === "Published" && workout.capabilities.canPrepareRevision && <WorkoutIconAction label="Arquivar ficha" disabled={disabled} onClick={() => setAction("archive")}><Archive /></WorkoutIconAction>}
      {workout.editorialStatus === "Draft" && workout.capabilities.canDelete && <WorkoutIconAction label="Excluir rascunho" destructive disabled={disabled} onClick={() => setAction("delete-draft")}><Trash2 /></WorkoutIconAction>}
    </div>
    {action && <WorkoutListActionContext workout={workout} library={library} kind={action} disabled={disabled} onClose={() => setAction(null)} />}
  </>
}

function WorkoutListActionContext({ workout, library, kind, disabled, onClose }: {
  workout: WorkoutListItem; library: WorkoutLibraryState; kind: WorkoutAction; disabled: boolean; onClose: () => void
}) {
  const { scope, ready } = useWorkoutScope()
  const client = useQueryClient()
  const router = useRouter()
  const query = useQuery({ queryKey: [...workoutKeys.all(scope), "list-action", workout.id, workout.revisionId, kind],
    retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, enabled: ready,
    meta: { skipGlobalErrorToast: true }, queryFn: async ({ signal }) => {
      const detail = await getWorkout(workout.id, signal)
      const revision = await getWorkoutRevision(workout.id, workout.revisionId, signal)
      const draft = revision.revision.editorialStatus === "Draft"
      const hasDraft = detail.revisions.some((r) => r.editorialStatus === "Draft")
      const allowed = kind === "publish" ? draft && revision.capabilities.canEdit
        : kind === "delete-draft" ? draft && revision.capabilities.canDelete && detail.capabilities.canDelete
        : kind === "revisions" ? revision.revision.editorialStatus === "Published" && detail.capabilities.canPrepareRevision
        : kind === "archive" && revision.revision.editorialStatus === "Published" && !hasDraft
      if (!allowed || !detail.version || detail.version !== revision.version || revision.revision.editorialStatus !== workout.editorialStatus)
        throw new WorkoutServiceError("A ficha foi alterada ou esta ação não está mais disponível. Atualize a listagem antes de continuar.")
      return { kind, id: detail.id, version: detail.version, name: revision.revision.name, studentId: detail.student.tenantUserId, publication: publicationSummary(revision) }
    } })
  function verify() { void client.invalidateQueries({ queryKey: workoutKeys.all(scope) }) }
  if (query.data && !query.isError) return <WorkoutActionDialog target={query.data} onClose={onClose} disabled={disabled || !ready}
    onVerify={verify} onDone={(action, result) => { if (action === "revisions" && result) router.push(workoutEditorHref(library, false, result.id)) }} />
  const failed = query.isError || query.fetchStatus === "paused"
  const publishing = kind === "publish"
  const compact = publishing || kind === "delete-draft" || kind === "archive"
  return <Dialog open onOpenChange={(open) => { if (!open) onClose() }}><DialogContent showCloseButton={!compact} overlayClassName={compact ? "backdrop-blur-none" : undefined} className={compact ? "max-w-md rounded-lg bg-surface-container-low p-5" : "rounded-lg"}>
    {compact ? <WorkoutConfirmationHeader name={workout.name} title={labels[kind]} description={describeWorkoutAction({ kind, name: workout.name })} /> : <DialogHeader><DialogTitle>{labels[kind]}</DialogTitle><DialogDescription>{workout.name}</DialogDescription></DialogHeader>}
    <div className={compact ? "ml-12 pt-3 text-sm" : "p-5 text-sm"} role={failed ? "alert" : "status"}>{failed
      ? query.error?.message || "Confira sua conexão antes de continuar. Nenhuma alteração foi enviada."
      : <span className="flex items-center gap-2 text-on-surface-variant"><Loader2 className="size-4 animate-spin" />Conferindo os dados da ficha...</span>}</div>
    <DialogFooter className={compact ? "flex-row flex-wrap items-center justify-end gap-2 border-0 p-0 pt-6" : undefined}><Button type="button" variant="outline" className={compact ? "rounded-lg bg-transparent text-xs" : undefined} onClick={onClose}>Cancelar</Button>
      {failed && <Button type="button" onClick={() => { verify(); onClose() }}><RefreshCw />Atualizar listagem</Button>}</DialogFooter>
  </DialogContent></Dialog>
}
export function WorkoutPublishButton({ revision, ...callbacks }: { revision: WorkoutRevision } & Callbacks) {
  const [target, setTarget] = useState<Target | null>(null)
  return <>
    <Button type="button" disabled={callbacks.disabled || !revision.version || !revision.capabilities.canEdit} onClick={() => {
      if (revision.version) setTarget({ kind: "publish", id: revision.workoutId, version: revision.version, name: revision.revision.name, studentId: revision.student.tenantUserId, publication: publicationSummary(revision) })
    }}><CheckCircle2 />Publicar treino</Button>
    {target && <WorkoutActionDialog target={target} onClose={() => setTarget(null)} {...callbacks} />}
  </>
}
export function WorkoutTemplateActions({ model, showDelete = true, beforeInstantiate, library, ...callbacks }: { model: WorkoutTemplateListItem; showDelete?: boolean; beforeInstantiate?: () => boolean; library?: WorkoutLibraryState } & Callbacks) {
  const [target, setTarget] = useState<Target | null>(null)
  return <>
    <div className="flex w-full flex-wrap items-center justify-between gap-2">
      {model.capabilities.canInstantiate && <Button type="button" className="h-auto whitespace-normal py-1.5 text-xs" disabled={callbacks.disabled} onClick={() => { if (!beforeInstantiate || beforeInstantiate()) setTarget({ kind: "instantiate", id: model.id, version: model.version, name: model.name }) }}><CopyPlus />Criar treino a partir deste Template</Button>}
      <div className="ml-auto flex items-center gap-1">
        {library && <WorkoutIconAction href={workoutDetailHref(model.id, library, true)} label="Ver Template"><Eye /></WorkoutIconAction>}
        {library && model.capabilities.canEdit && <WorkoutIconAction href={workoutEditorHref(library, true, model.id)} label="Editar Template"><Pencil /></WorkoutIconAction>}
        {showDelete && model.capabilities.canDelete && <WorkoutIconAction label="Excluir Template" destructive disabled={callbacks.disabled} onClick={() => setTarget({ kind: "delete-template", id: model.id, version: model.version, name: model.name })}><Trash2 /></WorkoutIconAction>}
      </div>
    </div>
    {target && <WorkoutActionDialog target={target} onClose={() => setTarget(null)} {...callbacks} />}
  </>
}
function WorkoutActionDialog({ target, onClose, onDone, onVerify, disabled }: { target: Target; onClose: () => void } & Callbacks) {
  const { scope, ready } = useWorkoutScope()
  const client = useQueryClient()
  const [studentId, setStudentId] = useState("")
  const mounted = useRef(true)
  const submitting = useRef(false)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const publishing = target.kind === "publish"
  const queryOptions = { retry: false as const, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, meta: { skipGlobalErrorToast: true } }
  // Published includes expired revisions still carrying the exclusive publication slot.
  const candidates = useQuery({ ...queryOptions, queryKey: [...workoutKeys.all(scope), "replacement", target.id, target.version],
    queryFn: ({ signal }) => listWorkouts({ page: 1, pageSize: 10, studentTenantUserId: target.studentId, editorialStatus: "Published" }, signal), enabled: ready && publishing })
  const candidate = candidates.data?.items[0]
  const replacement = useQuery({ ...queryOptions, queryKey: [...workoutKeys.all(scope), "replacement-detail", candidate?.id, target.version],
    queryFn: ({ signal }) => getWorkout(candidate!.id, signal), enabled: ready && publishing && Boolean(candidate) && !candidates.isError })
  const replacementHeader = replacement.data?.revisions.find((r) => r.id === candidate?.revisionId && r.editorialStatus === "Published")
  const contextLoading = publishing && (candidates.isPending || candidates.isFetching || Boolean(candidate) && (replacement.isPending || replacement.isFetching))
  const contextFailed = publishing && (candidates.isError || candidates.fetchStatus === "paused" || Boolean(candidate) && (replacement.isError || replacement.fetchStatus === "paused" || !contextLoading && (!replacementHeader || !replacement.data?.version)))
  const mutation = useMutation({ retry: false, networkMode: "always", meta: { skipGlobalErrorToast: true },
    mutationFn: async () => {
      if (disabled || !ready || contextLoading || contextFailed) throw new WorkoutServiceError("Recarregue os dados antes de confirmar.")
      if (target.kind === "delete-draft") { await deleteWorkoutDraft(target.id, target.version); return }
      if (target.kind === "delete-template") { await deleteWorkoutTemplate(target.id, target.version); return }
      if (target.kind === "instantiate") return instantiateWorkoutTemplate(target.id, target.version, studentId)
      return workoutTransition(target.id, target.kind, { version: target.version,
        ...(publishing && candidate && replacement.data?.version && replacementHeader ? { replacementWorkoutId: candidate.id,
          replacementRevisionId: replacementHeader.id, replacementVersion: replacement.data.version } : {}) })
    },
    onSuccess: (result) => {
      if (!mounted.current) { void client.invalidateQueries({ queryKey: workoutKeys.all(scope) }); return }
      if (result?.pendingRequirements.length) appToast.warning("Rascunho criado com pendências", pendingDescription(result.pendingRequirements))
      else appToast.success(target.kind === "instantiate" ? "Rascunho criado" : target.kind === "publish" ? "Ficha publicada" : target.kind === "archive" ? "Ficha arquivada" : target.kind === "revisions" ? "Revisão preparada" : "Exclusão concluída")
      onDone(target.kind, result)
      onClose()
      // Navigate before a deleted detail refetches to 404 and unmounts its action dialog.
      void client.invalidateQueries({ queryKey: workoutKeys.all(scope) })
    },
    onSettled: () => { submitting.current = false },
  })
  const failure = mutation.error
  const uncertain = failure instanceof WorkoutServiceError && failure.uncertain
  const failureStatus = failure instanceof WorkoutServiceError ? failure.status : undefined
  const versionConflict = failureStatus === 409 && failure instanceof WorkoutServiceError && failure.code?.endsWith("version_conflict")
  const failureTitle = uncertain ? "Gravação não confirmada" : versionConflict ? "Conflito de versão" : failureStatus === 401 ? "Sessão expirada"
    : failureStatus === 403 ? "Acesso negado" : failureStatus === 404 ? "Registro não encontrado" : failureStatus === 429 ? "Limite de requisições atingido"
    : failureStatus === 400 ? "Dados inválidos" : "Não foi possível concluir a operação"
  const mustVerify = failure instanceof WorkoutServiceError && (failure.uncertain || failure.status === 409 || failure.status === 404 || failure.status === 403 || failure.status === 401)
  const destructive = target.kind === "delete-draft" || target.kind === "delete-template"
  const compact = publishing || destructive || target.kind === "archive"
  const confirmationTitle = publishing && candidate && !contextLoading && !contextFailed
    ? candidate.validity === "Expired" ? "Substituir ficha publicada e publicar?" : "Substituir ficha vigente e publicar?" : labels[target.kind]
  const confirmLabel = publishing ? candidate ? "Arquivar anterior e publicar" : "Publicar treino"
    : target.kind === "archive" ? "Arquivar treino" : destructive ? labels[target.kind] : "Confirmar"
  const pendingLabel = publishing ? "Publicando..." : destructive ? "Excluindo..." : target.kind === "archive" ? "Arquivando..." : "Processando..."
  const blocked = disabled || !ready || mutation.isPending || contextLoading || contextFailed || mustVerify || target.kind === "instantiate" && !studentId
  return <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending && !uncertain) onClose() }}>
    <DialogContent showCloseButton={!compact && !mutation.isPending && !uncertain} overlayClassName={compact ? "backdrop-blur-none" : undefined} className={compact ? "max-w-md rounded-lg bg-surface-container-low p-5" : "rounded-lg"}>
      {compact ? <WorkoutConfirmationHeader name={target.name} title={confirmationTitle}
        description={publishing && candidate && !contextLoading && !contextFailed ? "O aluno já possui uma ficha publicada. Ao publicar esta nova ficha, a anterior será arquivada, preservando o histórico." : describeWorkoutAction(target)}>
        {publishing && target.publication && <div className="mt-3 break-words rounded-lg border border-border bg-surface-container p-3 text-xs leading-4 text-on-surface">
          Aluno: {target.publication.student} | Principal: {target.publication.instructor} | Vigência: {target.publication.startsOn ? workoutDate(target.publication.startsOn) : "Na publicação"} – {target.publication.endsOn ? workoutDate(target.publication.endsOn) : "Sem data final"}
        </div>}
      </WorkoutConfirmationHeader> : <DialogHeader><DialogTitle>{labels[target.kind]}</DialogTitle><DialogDescription className="break-words">{target.name}</DialogDescription></DialogHeader>}
      <div className={compact ? "ml-12 space-y-3 pt-3 text-sm empty:hidden" : "space-y-4 p-5 text-sm"}>
        {!compact && <p className="text-on-surface-variant">{describeWorkoutAction(target)}</p>}
        {target.kind === "instantiate" && <div className="space-y-2"><label htmlFor="template-target-student" className="text-xs font-medium">Aluno</label>
          <WorkoutStudentSelect id="template-target-student" scope={scope} enabled={!mutation.isPending && !mustVerify} value={studentId} onChange={setStudentId} />
        </div>}
        {contextLoading && <p role="status" className="flex items-center gap-2 text-on-surface-variant"><Loader2 className="size-4 shrink-0 animate-spin" />Conferindo a publicação atual do aluno...</p>}
        {contextFailed && <div role="alert" className="space-y-2 text-red-500"><p>Não foi possível conferir a publicação atual. Nenhuma alteração foi enviada.</p>
          <Button type="button" variant="outline" onClick={() => { void candidates.refetch(); if (candidate) void replacement.refetch() }}><RefreshCw />Conferir novamente</Button></div>}
        {publishing && !contextLoading && !contextFailed && candidate && replacementHeader && <div className="space-y-2 border-l-2 border-primary-container pl-3">
          <p className="font-medium">Substituir a ficha publicada?</p>
          <p className="break-words text-on-surface-variant">{replacementHeader.name} · Revisão {replacementHeader.number} · {workoutPersonName(replacement.data?.student ?? null)}</p>
          <p className="text-on-surface-variant">Ao confirmar, a publicação anterior será arquivada na mesma operação, com histórico preservado.</p>
        </div>}
        {failure && <div role="alert" className={`space-y-2 rounded border p-3 text-sm ${versionConflict ? "border-primary-container/40 bg-primary-container/5" : "border-red-500/40 bg-red-500/5"}`}>
          <p className={`font-medium ${versionConflict ? "text-primary-container" : "text-red-500"}`}>{failureTitle}</p>
          <p>{failure.message}</p>
          {failure instanceof WorkoutServiceError && failure.fields && <ul className="list-inside list-disc space-y-1">{Object.entries(failure.fields).flatMap(([path, messages]) => messages.map((message, i) => <li key={`${path}:${i}`} className="break-words">{message}</li>))}</ul>}
          {mustVerify && <Button type="button" variant="outline" onClick={() => { onVerify(target.kind === "instantiate" ? studentId : undefined); onClose() }}><RefreshCw />Conferir dados atualizados</Button>}
        </div>}
      </div>
      <DialogFooter className={compact ? "flex-row flex-wrap items-center justify-end gap-2 border-0 p-0 pt-6" : undefined}>
        <Button type="button" variant="outline" className={compact ? "rounded-lg bg-transparent text-xs" : undefined} disabled={mutation.isPending || uncertain} onClick={onClose}>Cancelar</Button>
        <Button type="button" className={compact ? `h-auto min-h-8 whitespace-normal rounded-lg text-xs font-semibold ${destructive ? "bg-red-500 text-white hover:bg-red-500/90" : ""}` : undefined} variant={destructive ? "destructive" : "default"} disabled={blocked} onClick={() => { if (submitting.current || blocked) return; submitting.current = true; mutation.mutate() }}>
          {mutation.isPending ? <Loader2 className="animate-spin" /> : !compact && <CheckCircle2 />}
          {mutation.isPending ? pendingLabel : confirmLabel}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
}
