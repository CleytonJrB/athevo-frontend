"use client"

import { useEffect, useRef, useState, type ReactNode } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm, useWatch } from "react-hook-form"
import { useRouter } from "next/navigation"
import { AlertTriangle, ArrowLeft, Check, Dumbbell, FileText, Loader2, RefreshCw, Save } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useUnsavedChanges } from "@/hooks/use-unsaved-changes"
import { exerciseFormDefaults, exerciseFormInput, validateExerciseRelations, type ExerciseFormValues } from "@/lib/exercises/exercise-form"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import { exerciseLibraryHref, type ExerciseLibraryState } from "@/lib/exercises/exercise-navigation"
import { appToast } from "@/lib/toast"
import { createExercise, ExerciseServiceError, getExerciseEdit, updateExercise } from "@/services/exercises-service"
import type { ExerciseEdit } from "@/types/exercise"
import { ExerciseCategoryField, ExerciseMultiReferenceField } from "./exercise-reference-fields"

interface Props { initial?: ExerciseEdit; scope: ExerciseQueryScope; libraryState: ExerciseLibraryState }

export function ExerciseForm({ initial, scope, libraryState }: Props) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [version, setVersion] = useState(initial?.exerciseVersion)
  const [failure, setFailure] = useState<ExerciseServiceError | null>(null)
  const [reloading, setReloading] = useState(false)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const { control, register, handleSubmit, reset, setError, formState: { errors, isDirty, isSubmitting } } = useForm<ExerciseFormValues>({
    defaultValues: exerciseFormDefaults(initial), mode: "onTouched",
  })
  const fields = useWatch({ control }) as ExerciseFormValues
  const { allowNavigation, confirmDiscard } = useUnsavedChanges(isDirty || isSubmitting)
  const relationError = validateExerciseRelations(fields)
  const uncertain = Boolean(failure && (!failure.status || failure.status >= 500))
  const blocked = Boolean(failure && (uncertain || [401, 403, 404, 409].includes(failure.status ?? 0)
    || failure.code === "EXERCISE_REFERENCE_UNAVAILABLE"))
  const busy = isSubmitting || reloading
  const libraryHref = exerciseLibraryHref(libraryState)
  const mutation = useMutation({
    retry: false,
    meta: { skipGlobalErrorToast: true },
    mutationFn: (values: ExerciseFormValues) => initial
      ? updateExercise(initial.id, { ...exerciseFormInput(values), expectedExerciseVersion: version! })
      : createExercise(exerciseFormInput(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: exerciseKeys.all(scope) })
      if (!mounted.current) return
      allowNavigation()
      appToast.success(initial ? "Exercício atualizado" : "Exercício cadastrado")
      router.push(exerciseLibraryHref({ ...libraryState, page: initial ? libraryState.page : 1 }))
    },
    onError: (error) => {
      if (!mounted.current) return
      const problem = error instanceof ExerciseServiceError ? error : new ExerciseServiceError("Não foi possível confirmar a operação. Confira a biblioteca antes de tentar novamente.")
      setFailure(problem)
      const fieldNames: Record<string, keyof ExerciseFormValues> = { name: "name", description: "description", categoryid: "category", muscles: "primaryMuscles", equipmentids: "equipment" }
      for (const [key, messages] of Object.entries(problem.fields ?? {})) {
        const field = fieldNames[key.toLowerCase()]
        if (field && messages[0]) setError(field, { message: messages[0] }, { shouldFocus: true })
      }
    },
  })

  async function submit(values: ExerciseFormValues) {
    if (inFlight.current || blocked || validateExerciseRelations(values) || (initial && !version)) return
    inFlight.current = true
    setFailure(null)
    try { await mutation.mutateAsync(values) } catch { /* The inline error preserves the draft. */ }
    finally { inFlight.current = false }
  }

  async function reload() {
    if (!initial || !confirmDiscard()) return
    setReloading(true)
    try {
      const latest = await getExerciseEdit(initial.id)
      if (!mounted.current) return
      if (!latest.canEdit) throw new ExerciseServiceError("Seu acesso à edição está indisponível.", 403)
      reset(exerciseFormDefaults(latest))
      setVersion(latest.exerciseVersion)
      setFailure(null)
      queryClient.setQueryData(exerciseKeys.edit(scope, initial.id), latest)
      await queryClient.invalidateQueries({ queryKey: exerciseKeys.references(scope, "muscles") })
      await queryClient.invalidateQueries({ queryKey: exerciseKeys.references(scope, "equipment") })
      await queryClient.invalidateQueries({ queryKey: exerciseKeys.references(scope, "categories") })
    } catch (error) {
      if (mounted.current) setFailure(error instanceof ExerciseServiceError ? error : new ExerciseServiceError("Não foi possível recarregar os dados."))
    } finally { if (mounted.current) setReloading(false) }
  }

  return <div className="mx-auto w-full max-w-3xl space-y-6">
    <div className="space-y-2">
      <Button href={libraryHref} variant="link" className="h-auto justify-start p-0 text-xs text-on-surface-variant"><ArrowLeft />Voltar para Biblioteca de Exercícios</Button>
      <h1 className="text-2xl font-semibold text-on-surface">{initial ? "Editar exercício" : "Novo exercício"}</h1>
    </div>
    {failure && <div role="alert" tabIndex={-1} className="space-y-3 rounded-md border border-error/50 bg-error/5 p-4 text-sm">
      <p className="flex items-center gap-2 font-semibold text-error"><AlertTriangle className="size-4 shrink-0" />{failure.status === 409 ? "Não foi possível salvar esta versão" : "Não foi possível concluir a operação"}</p>
      <p className="break-words text-on-surface-variant">{failure.message}</p>
      {blocked && <p className="text-on-surface-variant">{uncertain ? "O resultado do envio não foi confirmado. Confira os dados na biblioteca antes de fazer outro envio." : "Seu rascunho foi mantido. Recarregue os dados antes de salvar novamente."}</p>}
      {initial && blocked && <Button type="button" variant="outline" disabled={busy} onClick={() => void reload()}><RefreshCw className={reloading ? "animate-spin" : ""} />Recarregar dados</Button>}
      {uncertain && !initial && <Button href={libraryHref} variant="outline">Conferir biblioteca</Button>}
    </div>}
    <form noValidate onSubmit={(event) => { void handleSubmit(submit)(event) }} className="space-y-6" aria-busy={busy}>
      <fieldset disabled={busy} className="min-w-0 space-y-6 disabled:opacity-70">
        <FormSection title="1. Informações gerais" icon={<FileText className="size-4" />}>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3"><label htmlFor="exercise-name" className="text-sm font-medium">Nome do exercício <span aria-hidden="true" className="text-error">*</span></label><span className="shrink-0 text-xs tabular-nums text-on-surface-variant">{fields.name.length}/200</span></div>
            <Input id="exercise-name" maxLength={200} aria-required="true" aria-invalid={Boolean(errors.name)} aria-describedby={errors.name ? "exercise-name-error" : undefined}
              placeholder="Ex: Agachamento búlgaro com halteres" autoComplete="off" className="h-10 border-outline-variant bg-surface-container text-on-surface"
              {...register("name", { validate: (value) => value.trim().length >= 2 && value.trim().length <= 200 || "Informe um nome entre 2 e 200 caracteres." })} />
            {errors.name && <p role="alert" id="exercise-name-error" className="text-xs text-error">{errors.name.message}</p>}
          </div>
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-3"><label htmlFor="exercise-description" className="text-sm font-medium">Descrição e orientações</label><span className="shrink-0 text-xs tabular-nums text-on-surface-variant">{fields.description.length}/10000</span></div>
            <textarea id="exercise-description" rows={5} maxLength={10000} placeholder="Descreva a execução, postura e pontos de atenção..."
              aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? "exercise-description-error" : undefined}
              className="min-h-32 w-full resize-y rounded-md border border-outline-variant bg-surface-container px-3 py-2 text-sm outline-none focus-visible:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container/20"
              {...register("description", { maxLength: { value: 10000, message: "Use até 10000 caracteres." } })} />
            {errors.description && <p role="alert" id="exercise-description-error" className="text-xs text-error">{errors.description.message}</p>}
          </div>
          <ExerciseCategoryField control={control} scope={scope} disabled={busy} />
        </FormSection>
        <FormSection title="2. Músculos trabalhados" icon={<Dumbbell className="size-4" />} count={`${fields.primaryMuscles.length + fields.secondaryMuscles.length}/50`}>
          <ExerciseMultiReferenceField control={control} scope={scope} name="primaryMuscles" label="Músculos principais" disabled={busy}
            excludedValues={fields.secondaryMuscles.map((item) => item.value)} maxValues={50 - fields.secondaryMuscles.length} />
          <ExerciseMultiReferenceField control={control} scope={scope} name="secondaryMuscles" label="Músculos secundários" disabled={busy}
            excludedValues={fields.primaryMuscles.map((item) => item.value)} maxValues={50 - fields.primaryMuscles.length} />
        </FormSection>
        <FormSection title="3. Equipamentos" icon={<Dumbbell className="size-4" />} count={`${fields.equipment.length}/50`}>
          <ExerciseMultiReferenceField control={control} scope={scope} name="equipment" label="Equipamentos utilizados" disabled={busy} />
        </FormSection>
      </fieldset>
      {relationError && <p role="alert" className="flex items-start gap-2 rounded-md border border-error/40 p-3 text-sm text-error"><AlertTriangle className="mt-0.5 size-4 shrink-0" />{relationError}</p>}
      <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
        <Button type="button" variant="outline" size="lg" disabled={busy} onClick={() => { if (confirmDiscard()) { allowNavigation(); router.push(libraryHref) } }}>Cancelar</Button>
        <Button type="submit" size="lg" disabled={busy || blocked || Boolean(relationError) || (Boolean(initial) && !version)} className="bg-primary-container text-black hover:bg-primary-container/90">
          {busy ? <Loader2 className="animate-spin" /> : initial ? <Save /> : <Check />}
          {busy ? "Salvando..." : initial ? "Salvar alterações" : "Cadastrar exercício"}
        </Button>
      </div>
    </form>
  </div>
}

function FormSection({ title, icon, count, children }: { title: string; icon: ReactNode; count?: string; children: ReactNode }) {
  return <section className="min-w-0 space-y-5 rounded-lg border border-outline-variant bg-surface-container-low p-4 sm:p-6">
    <div className="flex items-center justify-between gap-3 border-b border-outline-variant pb-3"><h2 className="flex min-w-0 items-center gap-2 text-base font-semibold"><span className="shrink-0 text-primary-container">{icon}</span>{title}</h2>{count && <span className="shrink-0 text-xs tabular-nums text-on-surface-variant" aria-label={`${count} selecionados`}>{count}</span>}</div>
    {children}
  </section>
}
