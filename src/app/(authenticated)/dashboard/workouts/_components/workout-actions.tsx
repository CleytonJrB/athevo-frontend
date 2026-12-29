"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Archive, CheckCircle2, CopyPlus, FilePlus2, Loader2, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { workoutKeys } from "@/lib/workouts/workout-query-keys"
import { workoutPersonName } from "@/lib/workouts/workout-navigation"
import { appToast } from "@/lib/toast"
import { deleteWorkoutDraft, deleteWorkoutTemplate, getWorkout, instantiateWorkoutTemplate, listWorkouts,
  workoutTransition, WorkoutServiceError } from "@/services/workouts-service"
import type { WorkoutDetail, WorkoutRevision, WorkoutTemplateDetail, WorkoutWriteResult } from "@/types/workout"
import { WorkoutStudentSelect } from "./workout-student-select"

export type WorkoutAction = "publish" | "archive" | "revisions" | "delete-draft" | "delete-template" | "instantiate"
const labels: Record<WorkoutAction, string> = { publish: "Publicar rascunho", archive: "Arquivar ficha", revisions: "Preparar revisão",
  "delete-draft": "Excluir rascunho", "delete-template": "Excluir Template", instantiate: "Criar rascunho a partir do Template" }
function pendingDescription(paths: string[]) {
  const labels = paths.map((path) => path === "objective" ? "Objetivo não informado" : path === "weeklySessions" ? "Frequência não informada"
    : path === "studentTenantUserId" ? "Cadastro do aluno inativo" : path === "responsibleInstructorTenantUserId" ? "Professor principal indisponível"
    : path.endsWith("exerciseId") ? "Exercício indisponível" : "Divisões ou prescrições incompletas")
  return [...new Set(labels)].join(". ") + "."
}
interface Target { kind: WorkoutAction; id: string; version: string; name: string; studentId?: string }
interface Callbacks { disabled: boolean; onDone: (kind: WorkoutAction, result?: WorkoutWriteResult) => void; onVerify: (studentId?: string) => void }

export function WorkoutActions({ detail, revision, ...callbacks }: { detail: WorkoutDetail; revision: WorkoutRevision } & Callbacks) {
  const [target, setTarget] = useState<Target | null>(null)
  const hasDraft = detail.revisions.some((r) => r.editorialStatus === "Draft")
  const draft = revision.revision.editorialStatus === "Draft"
  const disabled = callbacks.disabled || !detail.version || revision.version !== detail.version
  function select(kind: WorkoutAction) { if (detail.version) setTarget({ kind, id: detail.id, version: detail.version, name: revision.revision.name, studentId: detail.student.tenantUserId }) }
  return <>
    <div className="flex flex-wrap gap-2">
      {draft && revision.capabilities.canEdit && <Button type="button" disabled={disabled} onClick={() => select("publish")}><CheckCircle2 />Publicar rascunho</Button>}
      {detail.capabilities.canPrepareRevision && <Button type="button" variant="outline" disabled={disabled} onClick={() => select("revisions")}><FilePlus2 />Preparar revisão</Button>}
      {revision.revision.editorialStatus === "Published" && !hasDraft && <Button type="button" variant="outline" disabled={disabled} onClick={() => select("archive")}><Archive />Arquivar ficha</Button>}
      {draft && revision.capabilities.canDelete && detail.capabilities.canDelete && <Button type="button" variant="destructive" disabled={disabled} onClick={() => select("delete-draft")}><Trash2 />Excluir rascunho</Button>}
    </div>
    {target && <WorkoutActionDialog target={target} onClose={() => setTarget(null)} {...callbacks} />}
  </>
}
export function WorkoutTemplateActions({ model, ...callbacks }: { model: WorkoutTemplateDetail } & Callbacks) {
  const [target, setTarget] = useState<Target | null>(null)
  return <>
    <div className="flex flex-wrap gap-2">
      {model.capabilities.canInstantiate && <Button type="button" disabled={callbacks.disabled} onClick={() => setTarget({ kind: "instantiate", id: model.id, version: model.version, name: model.name })}><CopyPlus />Criar treino a partir deste Template</Button>}
      {model.capabilities.canDelete && <Button type="button" variant="destructive" disabled={callbacks.disabled} onClick={() => setTarget({ kind: "delete-template", id: model.id, version: model.version, name: model.name })}><Trash2 />Excluir Template</Button>}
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
  const blocked = disabled || !ready || mutation.isPending || contextLoading || contextFailed || mustVerify || target.kind === "instantiate" && !studentId
  return <Dialog open onOpenChange={(open) => { if (!open && !mutation.isPending && !uncertain) onClose() }}>
    <DialogContent showCloseButton={!mutation.isPending && !uncertain} className="rounded-lg">
      <DialogHeader><DialogTitle>{labels[target.kind]}</DialogTitle><DialogDescription className="break-words">{target.name}</DialogDescription></DialogHeader>
      <div className="space-y-4 p-5 text-sm">
        <p className="text-on-surface-variant">{target.kind === "delete-template" ? "As fichas já criadas a partir deste modelo não serão alteradas. A exclusão do modelo não pode ser desfeita nesta tela."
          : target.kind === "delete-draft" ? "Somente o rascunho será excluído. As revisões publicadas e seu histórico serão preservados."
          : target.kind === "archive" ? "A ficha deixará de ser a publicação vigente. A prescrição e o histórico serão preservados."
          : target.kind === "revisions" ? "Uma nova revisão em rascunho será preparada a partir da última publicação. A versão publicada não será alterada."
          : target.kind === "instantiate" ? "Uma cópia independente será criada em rascunho para o aluno selecionado, sem cargas individuais e sem publicação automática."
          : "A publicação terá efeito imediato e será validada novamente pelo servidor."}</p>
        {target.kind === "instantiate" && <div className="space-y-2"><label htmlFor="template-target-student" className="text-xs font-medium">Aluno</label>
          <WorkoutStudentSelect id="template-target-student" scope={scope} enabled={!mutation.isPending && !mustVerify} value={studentId} onChange={setStudentId} />
        </div>}
        {contextLoading && <p role="status" className="flex items-center gap-2 text-on-surface-variant"><Loader2 className="size-4 animate-spin" />Conferindo a publicação atual do aluno...</p>}
        {contextFailed && <div role="alert" className="space-y-2 text-error"><p>Não foi possível conferir a publicação atual. Nenhuma alteração foi enviada.</p>
          <Button type="button" variant="outline" onClick={() => { void candidates.refetch(); if (candidate) void replacement.refetch() }}><RefreshCw />Conferir novamente</Button></div>}
        {publishing && !contextLoading && !contextFailed && candidate && replacementHeader && <div className="space-y-2 border-l-2 border-primary-container pl-3">
          <p className="font-medium">Substituir a ficha publicada?</p>
          <p className="break-words text-on-surface-variant">{replacementHeader.name} · Revisão {replacementHeader.number} · {workoutPersonName(replacement.data?.student ?? null)}</p>
          <p className="text-on-surface-variant">Ao confirmar, a publicação anterior será arquivada na mesma operação, com histórico preservado.</p>
        </div>}
        {failure && <div role="alert" className={`space-y-2 rounded border p-3 text-sm ${versionConflict ? "border-primary-container/40 bg-primary-container/5" : "border-error/40 bg-error/5"}`}>
          <p className={`font-medium ${versionConflict ? "text-primary-container" : "text-error"}`}>{failureTitle}</p>
          <p>{failure.message}</p>
          {failure instanceof WorkoutServiceError && failure.fields && <ul className="list-inside list-disc space-y-1">{Object.entries(failure.fields).flatMap(([path, messages]) => messages.map((message, i) => <li key={`${path}:${i}`} className="break-words">{message}</li>))}</ul>}
          {mustVerify && <Button type="button" variant="outline" onClick={() => { onVerify(target.kind === "instantiate" ? studentId : undefined); onClose() }}><RefreshCw />Conferir dados atualizados</Button>}
        </div>}
      </div>
      <DialogFooter>
        <Button type="button" variant="outline" disabled={mutation.isPending || uncertain} onClick={onClose}>Cancelar</Button>
        <Button type="button" variant={destructive ? "destructive" : "default"} disabled={blocked} onClick={() => { if (submitting.current || blocked) return; submitting.current = true; mutation.mutate() }}>
          {mutation.isPending ? <Loader2 className="animate-spin" /> : destructive ? <Trash2 /> : <CheckCircle2 />}
          {mutation.isPending ? "Processando..." : publishing && candidate ? "Publicar e substituir" : "Confirmar"}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
}
