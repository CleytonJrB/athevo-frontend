"use client"

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type SetStateAction } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { ArrowLeft, BookOpen, CheckCircle2, Loader2, RefreshCw, Save, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { workoutKeys } from "@/lib/workouts/workout-query-keys"
import { readWorkoutState, workoutDetailHref, workoutEditorHref, workoutLibraryHref, workoutPersonName, workoutUuid } from "@/lib/workouts/workout-navigation"
import { blankPrescription, validateWorkoutForm, workoutContent, workoutFormState, type DivisionForm, type WorkoutFormErrors, type WorkoutFormState } from "@/lib/workouts/workout-form"
import { appToast } from "@/lib/toast"
import { getWorkoutEdit, getWorkoutResponsible, getWorkoutTemplate, saveWorkout, saveWorkoutTemplate, WorkoutServiceError } from "@/services/workouts-service"
import type { ExerciseListItem } from "@/types/exercise"
import type { WorkoutRevision, WorkoutTemplateDetail } from "@/types/workout"
import { pendingDescription, WorkoutPublishButton } from "./workout-actions"
import { WorkoutDivisionEditor } from "./workout-division-editor"
import { WorkoutConfirmDialog, type WorkoutConfirmation } from "./workout-confirm-dialog"
import { WorkoutExerciseLibrary } from "./workout-exercise-library"
import { WorkoutFormField, workoutInputStyle } from "./workout-form-fields"
import { WorkoutError, WorkoutGate, WorkoutLoading, WorkoutMessage } from "./workout-state"
import { WorkoutStudentSelect } from "./workout-student-select"
import { WorkoutTemplateStarter } from "./workout-template-starter"
import { ExerciseDetailsSheet } from "../../exercises/_components/exercise-details-sheet"

const options = { retry: false as const, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, meta: { skipGlobalErrorToast: true } }
const exerciseState = { search: "", page: 1, scope: "all" as const }
const subscribeDesktop = (notify: () => void) => { const media = window.matchMedia("(min-width: 1024px)"); media.addEventListener("change", notify); return () => media.removeEventListener("change", notify) }
const getDesktop = () => window.matchMedia("(min-width: 1024px)").matches
const getServerDesktop = () => false

export function WorkoutEditor({ id, template = false }: { id?: string; template?: boolean }) {
  const { scopeId } = useWorkoutScope()
  return <WorkoutGate>{id && !workoutUuid.test(id) ? <WorkoutMessage error title="Endereço inválido" description="O conteúdo solicitado não está disponível." />
    : <WorkoutEditorLoader key={`${scopeId}:${id ?? "new"}:${template}`} id={id} template={template} />}</WorkoutGate>
}
function WorkoutEditorLoader({ id, template }: { id?: string; template: boolean }) {
  const { scope, ready } = useWorkoutScope()
  const [generation, setGeneration] = useState(0)
  const params = useSearchParams()
  const library = { ...readWorkoutState(params), ...(template ? { view: "templates" as const } : {}) }
  const query = useQuery<WorkoutRevision | WorkoutTemplateDetail>({
    ...options, queryKey: template ? [...workoutKeys.template(scope, id ?? ""), "editor"] : workoutKeys.edit(scope, id ?? ""),
    queryFn: ({ signal }) => template ? getWorkoutTemplate(id!, signal) : getWorkoutEdit(id!, signal), enabled: ready && Boolean(id)
  })
  async function reload() { const result = await query.refetch(); if (result.isSuccess) setGeneration((n) => n + 1) }
  if (id && !query.data) {
    if (query.isError || query.fetchStatus === "paused") return <WorkoutError error={query.error} paused={query.fetchStatus === "paused"} backHref={workoutLibraryHref(library)} onRetry={() => void reload()} retrying={query.isFetching} />
    return <WorkoutLoading />
  }
  const initial = query.data
  if (id && initial && (!initial.capabilities.canEdit || "revision" in initial && initial.revision.editorialStatus !== "Draft")) return <WorkoutMessage error title="Edição indisponível" description="Este conteúdo não pode ser editado no seu escopo. Uma publicação exige uma revisão em rascunho."><Button href={workoutDetailHref(id, library, template)}>Ver detalhes</Button></WorkoutMessage>
  return <WorkoutEditorForm key={generation} id={id} template={template} initial={initial} reloading={query.isFetching} reload={reload} reloadError={query.isError ? query.error : undefined} />
}
function WorkoutEditorForm({ id, template, initial: loadedInitial, reloading, reload, reloadError }: {
  id?: string; template: boolean; initial?: WorkoutRevision | WorkoutTemplateDetail; reloading: boolean; reload: () => Promise<void>; reloadError?: unknown
}) {
  const router = useRouter()
  const params = useSearchParams()
  const library = { ...readWorkoutState(params), ...(template ? { view: "templates" as const } : {}) }
  const { scope, ready } = useWorkoutScope()
  const client = useQueryClient()
  // Freeze both data and concurrency version until an explicitly confirmed reload remounts the form.
  const [initial] = useState(loadedInitial)
  const [today] = useState(() => {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
  })
  const [form, setForm] = useState(() => workoutFormState(initial))
  const [baseline] = useState(() => JSON.stringify(form))
  const dirty = JSON.stringify(form) !== baseline
  const guard = useUnsavedChanges(dirty)
  const [errors, setErrors] = useState<WorkoutFormErrors>({})
  const [selected, setSelected] = useState(form.divisions[0]?.key ?? "")
  const [libraryOpen, setLibraryOpen] = useState(false)
  const [replaceKey, setReplaceKey] = useState<string | undefined>()
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  const [confirmation, setConfirmation] = useState<WorkoutConfirmation | null>(null)
  const confirmChange = useCallback((request: WorkoutConfirmation) => setConfirmation(request), [])
  const desktop = useSyncExternalStore(subscribeDesktop, getDesktop, getServerDesktop)
  const mounted = useRef(true)
  const submitting = useRef(false)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const principal = useQuery({
    ...options, queryKey: workoutKeys.responsible(scope, form.studentTenantUserId), queryFn: ({ signal }) => getWorkoutResponsible(form.studentTenantUserId, signal),
    enabled: ready && !template && Boolean(form.studentTenantUserId)
  })
  const missingPrincipal = Boolean(form.studentTenantUserId) && principal.isSuccess && principal.fetchStatus !== "paused" && !principal.data.responsibleInstructor
  const mutation = useMutation({
    retry: false, networkMode: "always", meta: { skipGlobalErrorToast: true }, mutationFn: async () => {
      if (!ready) throw new WorkoutServiceError("Não foi possível validar seu acesso.")
      if (template) return saveWorkoutTemplate(workoutContent(form, true), id && initial?.version ? { id, version: initial.version } : undefined)
      if (id && !initial?.version) throw new WorkoutServiceError("Recarregue a versão do rascunho.")
      return saveWorkout(workoutContent(form, false), id ? { id, version: initial!.version! } : { studentTenantUserId: form.studentTenantUserId })
    }, onSuccess: (result) => {
      void client.invalidateQueries({ queryKey: workoutKeys.all(scope) })
      if (!mounted.current) return
      if ("pendingRequirements" in result && result.pendingRequirements.length) appToast.warning("Rascunho salvo com pendências", pendingDescription(result.pendingRequirements))
      else appToast.success(template ? "Template salvo" : "Rascunho salvo")
      guard.allowNavigation()
      router.replace(workoutLibraryHref(library))
    }, onSettled: () => { submitting.current = false }
  })
  const failure = mutation.error
  const locked = failure instanceof WorkoutServiceError && (failure.uncertain || [401, 403, 404, 409].includes(failure.status ?? 0))
  const disabled = !ready || mutation.isPending || locked || reloading
  const active = form.divisions.find((d) => d.key === selected) ?? form.divisions[0]
  const replacement = active?.items.some((item) => item.key === replaceKey) ? replaceKey : undefined
  const activeKey = active?.key
  const count = form.divisions.reduce((n, d) => n + d.items.length, 0)
  const addDisabled = disabled || !active || !replacement && (active.items.length >= 50 || count >= 200)
  function change(patch: Partial<WorkoutFormState>) { setForm((old) => ({ ...old, ...patch })) }
  const viewExercise = useCallback((value: string) => setExerciseId(value), [])
  const openLibrary = useCallback((key?: string) => { setReplaceKey(key); setLibraryOpen(true) }, [])
  const changeDivisions = useCallback((update: SetStateAction<DivisionForm[]>) => {
    setForm((old) => ({ ...old, divisions: typeof update === "function" ? update(old.divisions) : update }))
  }, [])

  const addExercise = useCallback((exercise: ExerciseListItem) => {
    if (addDisabled || !activeKey) return
    const reference = { id: exercise.id, name: exercise.name, isAvailable: true, sourceAttribution: null, textAttribution: null }
    const occurrence = replacement ? undefined : blankPrescription(reference)
    const apply = () => {
      setForm((old) => ({
        ...old, divisions: old.divisions.map((d) => d.key !== activeKey ? d : {
          ...d, items: replacement
            ? d.items.map((item) => item.key === replacement ? { ...item, exercise: reference } : item) : [...d.items, occurrence!]
        })
      }))
      setReplaceKey(undefined); setLibraryOpen(false)
    }
    if (replacement) confirmChange({ title: "Substituir exercício?", description: "Os valores da prescrição serão mantidos para revisão antes de salvar.", confirmLabel: "Substituir", onConfirm: apply })
    else apply()
  }, [addDisabled, activeKey, replacement, confirmChange])

  function navigate(href: string) { if (guard.confirmDiscard()) { guard.allowNavigation(); router.push(href) } }

  function verify(studentId?: string) {
    if (id) {
      if (dirty) confirmChange({ title: "Recarregar dados?", description: "Os dados mais recentes substituirão seu rascunho local. As alterações não salvas serão descartadas.", confirmLabel: "Descartar e recarregar", destructive: true, onConfirm: () => void reload() })
      else void reload()
    }
    else navigate(workoutLibraryHref({ ...library, view: template ? "templates" : "workouts", page: 1, search: "", studentTenantUserId: studentId || form.studentTenantUserId, editorialStatus: "Draft" }))
  }

  function submit() {
    if (disabled || submitting.current) return
    const nextErrors = validateWorkoutForm(form, template)
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) {
      const badDivision = Object.keys(nextErrors).map((path) => /^divisions\[(\d+)\]/.exec(path)).find(Boolean)
      if (badDivision) setSelected(form.divisions[Number(badDivision[1])]?.key ?? "")
      appToast.warning("Confira os campos", "Corrija os dados indicados antes de salvar.")
      return
    }
    submitting.current = true; mutation.mutate()
  }

  const fieldErrors = useMemo(() => {
    const merged = { ...errors }
    if (failure instanceof WorkoutServiceError && failure.fields) for (const [path, messages] of Object.entries(failure.fields)) merged[path] = messages.join(" ")
    return merged
  }, [errors, failure])

  const title = template ? id ? "Editar Template" : "Novo Template" : id ? "Editar treino" : "Novo treino"

  const picker = <WorkoutExerciseLibrary scope={scope} disabled={addDisabled} onAdd={addExercise} onView={viewExercise} />

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5">
      <Button
        type="button"
        variant="link"
        className="h-auto p-0 text-xs text-on-surface-variant"
        disabled={mutation.isPending}
        onClick={() => navigate(workoutLibraryHref(library))}
      >
        <ArrowLeft />Voltar para {template ? "Templates" : "Treinos"}
      </Button>

      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <h1 className="text-2xl font-semibold">{title}</h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <span role="status" className="mr-2 inline-flex items-center gap-1.5 text-xs text-on-surface-variant">
            {mutation.isPending ? <Loader2 className="size-3.5 animate-spin text-primary-container" /> : dirty ? <span className="size-2 rounded-full bg-amber-400" /> : null}
            {mutation.isPending ? "Salvando..." : dirty ? "Alterações não salvas" : id ? "Carregado" : "Não salvo"}
          </span>

          <Button type="submit" form="workout-editor-form" variant={template ? "default" : "outline"} disabled={disabled || Boolean(id) && !dirty} className="text-xs">
            {mutation.isPending
              ? <Loader2 className="animate-spin" />
              : template
                ? <Save />
                : null}
            {template ? "Salvar Template" : "Salvar rascunho"}
          </Button>
          {!template && (initial && "revision" in initial
            ? <WorkoutPublishButton revision={initial} disabled={disabled || dirty} onDone={(_, result) => { if (result) { guard.allowNavigation(); router.replace(workoutDetailHref(result.id, library)) } }} onVerify={() => verify()} />
            : <Button type="button" disabled title="Salve o rascunho antes de publicar." className="text-xs"><CheckCircle2 />Publicar treino</Button>)
          }
        </div>
      </header>

      {!id && !template &&
        <WorkoutTemplateStarter
          scope={scope}
          disabled={disabled}
          confirmDiscard={guard.confirmDiscard}
          onCreated={(result) => {
            guard.allowNavigation(); router.replace(workoutEditorHref({ ...library, view: "workouts" }, false, result.id))
          }}
          onVerify={verify}
        />
      }

      {Boolean(failure || reloadError) && <div role="alert" className={`space-y-3 rounded-lg border p-4 text-sm ${failure instanceof WorkoutServiceError && failure.status === 409 ? "border-amber-500/40 bg-amber-500/5" : "border-red-500/40 bg-red-500/5"}`}>
        <h2 className="font-semibold">{failure instanceof WorkoutServiceError && failure.uncertain ? "Gravação não confirmada" : failure instanceof WorkoutServiceError && failure.status === 409 ? "Conflito de versão" : "Não foi possível concluir a operação"}</h2>
        <p>{failure?.message ?? (reloadError instanceof Error ? reloadError.message : "Não foi possível recarregar os dados.")}</p>
        <p>Seu rascunho foi mantido nesta tela.{locked ? " Confira os dados antes de tentar novamente." : ""}</p>
        {failure instanceof WorkoutServiceError && failure.fields && <ul className="list-inside list-disc">{Object.entries(failure.fields).flatMap(([path, messages]) => messages.map((message, n) => <li key={`${path}:${n}`}>{message}</li>))}</ul>}
        {Boolean(locked || reloadError) && <Button type="button" variant="outline" disabled={reloading} onClick={() => verify()}><RefreshCw />{id ? "Recarregar dados" : "Conferir registros salvos"}</Button>}
      </div>}

      <form id="workout-editor-form" onSubmit={(event) => { event.preventDefault(); submit() }} className="space-y-5">
        <fieldset disabled={disabled} className="min-w-0 space-y-4 rounded-lg border border-border bg-surface p-4 sm:p-5">
          <legend className="sr-only">Dados {template ? "do Template" : "da ficha"}</legend>
          <h2 className="border-b border-border pb-2 text-sm font-semibold">{template ? "Dados do Template" : "Dados da Ficha"}</h2>
          <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <WorkoutFormField id="workout-name" path="name" label="Nome (2-200 caracteres) *" placeholder={template ? "Ex: Template Hipertrofia A/B/C" : "Ex: Hipertrofia A/B/C"} value={form.name} onChange={(name) => change({ name })} maxLength={200} errors={fieldErrors} disabled={disabled} />
            {!template && <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="workout-student" className="text-[11px] text-on-surface-variant">Aluno *</label>
              {initial && "student" in initial ? <Input id="workout-student" readOnly value={workoutPersonName(initial.student)} className={workoutInputStyle} /> : <WorkoutStudentSelect id="workout-student" scope={scope} value={form.studentTenantUserId} size="sm" enabled={!disabled} onChange={(studentTenantUserId) => change({ studentTenantUserId })} />}
              {fieldErrors.studentTenantUserId && <p className="text-xs text-red-500">{fieldErrors.studentTenantUserId}</p>}</div>}
            <WorkoutFormField id="workout-objective" path="objective" label={template ? "Objetivo (até 200) *" : "Objetivo (texto livre, até 200)"} placeholder="Ex: Hipertrofia e ganho de força" value={form.objective} onChange={(objective) => change({ objective })} maxLength={200} errors={fieldErrors} disabled={disabled} />
            <WorkoutFormField id="workout-frequency" path="weeklySessions" label={template ? "Frequência sugerida (1-14 sessões/sem) *" : "Frequência (1-14 sessões/sem)"} value={form.weeklySessions} onChange={(weeklySessions) => change({ weeklySessions })} numeric min={1} max={14} errors={fieldErrors} disabled={disabled} />
          </div>
          <div className="grid min-w-0 gap-4 border-t border-border pt-3 sm:grid-cols-2 lg:grid-cols-4">
            {!template && <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="workout-start" className="text-[11px] text-on-surface-variant">Data inicial</label><Input id="workout-start" type="date" disabled value={today} className={`${workoutInputStyle} [color-scheme:dark] disabled:bg-surface-container/60 disabled:text-on-surface-variant disabled:opacity-100`} /></div>}
            {!template && <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="workout-end" className="text-[11px] text-on-surface-variant">Data final (opcional)</label>
              <Input id="workout-end" type="date" value={form.endsOn} onChange={(e) => change({ endsOn: e.target.value })} aria-invalid={Boolean(fieldErrors.endsOn)} className={`${workoutInputStyle} [color-scheme:dark]`} />
              {fieldErrors.endsOn && <p className="text-xs text-red-500">{fieldErrors.endsOn}</p>}</div>}
            {!template && <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor="workout-principal" className="text-[11px] text-on-surface-variant">Professor principal responsável</label>
              <output id="workout-principal" aria-live="polite" aria-atomic="true" className={`block min-h-8 w-full break-words rounded-lg border px-3 py-2 text-xs leading-4 ${missingPrincipal ? "border-[#f59e0b]/40 bg-[#f59e0b]/10 text-[#f59e0b]" : "border-border bg-surface-container/60 text-on-surface-variant"}`}>
                {!form.studentTenantUserId ? "Selecione um aluno" : principal.isError || principal.fetchStatus === "paused" ? "Consulta indisponível" : principal.isPending ? "Consultando..." : missingPrincipal ? "Pendência: aluno sem professor principal ativo" : workoutPersonName(principal.data?.responsibleInstructor ?? null)}
              </output>
              {(principal.isError || principal.fetchStatus === "paused") && <Button type="button" variant="link" onClick={() => void principal.refetch()}>Consultar novamente</Button>}
              {initial && "revision" in initial && initial.revision.responsibleInstructorTenantUserId !== principal.data?.responsibleInstructor?.tenantUserId && principal.isSuccess && <p className="text-xs text-on-surface-variant">Responsável no rascunho: {workoutPersonName(initial.revision.responsibleInstructor)}. O servidor revalidará o principal ao salvar.</p>}</div>}
            <div className={template ? "sm:col-span-2 lg:col-span-4" : "min-w-0"}><WorkoutFormField id="workout-notes" path="notes" label="Observações gerais (até 2000)" placeholder="Orientações gerais..." value={form.notes} onChange={(notes) => change({ notes })} maxLength={2000} errors={fieldErrors} disabled={disabled} multiline /></div>
          </div>
        </fieldset>

        {replacement && <div role="status" className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-primary-container pl-3 text-sm">Selecione na biblioteca o exercício substituto.<Button type="button" variant="ghost" onClick={() => { setReplaceKey(undefined); setLibraryOpen(false) }}><X />Cancelar substituição</Button></div>}

        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(240px,1fr)_minmax(0,2fr)]">
          {desktop && <aside className="sidebar-scrollbar sticky top-20 max-h-[calc(100dvh-7rem)] min-w-0 overflow-y-auto overscroll-contain pr-1 [color-scheme:dark] [scrollbar-gutter:stable]">{picker}</aside>}
          <WorkoutDivisionEditor divisions={form.divisions} selected={selected} onSelect={(key) => { setSelected(key); setReplaceKey(undefined) }} onChange={changeDivisions}
            template={template} disabled={disabled} errors={fieldErrors} onLibrary={openLibrary} onView={viewExercise} confirmChange={confirmChange} />
        </div>

        <footer className="flex flex-wrap items-center justify-end gap-3">
          {id && <Button type="button" variant="outline" disabled={mutation.isPending || reloading} onClick={() => verify()}><RefreshCw />Recarregar</Button>}
          <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => navigate(workoutLibraryHref(library))}>Cancelar</Button>
        </footer>

        {!template && (!id || dirty) && <p className="text-right text-xs text-on-surface-variant">Salve o rascunho antes de publicar.</p>}
      </form>

      {!desktop && <Sheet open={libraryOpen} onOpenChange={(open) => { setLibraryOpen(open); if (!open) setReplaceKey(undefined) }}>
        <SheetContent className="sidebar-scrollbar overflow-y-auto overscroll-contain [color-scheme:dark] data-[side=right]:w-full data-[side=right]:sm:max-w-lg"><SheetHeader><SheetTitle><BookOpen className="mr-2 inline size-4" />Adicionar exercício</SheetTitle><SheetDescription>Selecione um exercício para a divisão atual.</SheetDescription></SheetHeader>
          {libraryOpen && <div className="px-4 pb-6">{picker}</div>}
        </SheetContent>
      </Sheet>}

      {exerciseId && <ExerciseDetailsSheet readOnly open exerciseId={exerciseId} onOpenChange={(open) => { if (!open) setExerciseId(null) }} libraryState={exerciseState} onDeleted={() => { }} />}

      <WorkoutConfirmDialog request={confirmation} onClose={() => setConfirmation(null)} />
    </div>
  )
}
