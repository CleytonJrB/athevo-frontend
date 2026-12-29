"use client"

import { memo } from "react"
import { ArrowDown, ArrowUp, Copy, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import type { PrescriptionForm, WorkoutFormErrors } from "@/lib/workouts/workout-form"
import { WorkoutFormField, WorkoutIconButton, workoutInputStyle } from "./workout-form-fields"
import { ExerciseAttributionView } from "../../exercises/_components/exercise-attribution"
import type { ConfirmWorkoutChange } from "./workout-confirm-dialog"

const units = [{ value: "", label: "Unid." }, { value: "kg", label: "kg" }, { value: "lb", label: "lb" }]
interface Props {
  item: PrescriptionForm; path: string; index: number; total: number; template: boolean; disabled: boolean; canDuplicate: boolean; errors: WorkoutFormErrors
  onChange: (key: string, patch: Partial<PrescriptionForm>) => void; onMove: (key: string, delta: number) => void
  onDuplicate: (key: string) => void; onRemove: (key: string) => void; onReplace: (key: string) => void; onView: (id: string) => void
  confirmChange: ConfirmWorkoutChange
}
export const WorkoutItemEditor = memo(function WorkoutItemEditor({ item, path, index, total, template, disabled, canDuplicate, errors, onChange, onMove, onDuplicate, onRemove, onReplace, onView, confirmChange }: Props) {
  const error = errors[path] ?? errors[`${path}.exerciseId`]
  function mode(next: PrescriptionForm["mode"]) {
    if (next === item.mode) return
    const apply = () => onChange(item.key, { mode: next, repetitionMin: "", repetitionMax: "", durationSeconds: "" })
    if (item.repetitionMin || item.repetitionMax || item.durationSeconds) confirmChange({ title: "Alternar modo de prescrição?", description: "Os valores de repetições ou tempo serão limpos. Séries, carga, descanso e observações serão mantidos.", confirmLabel: "Limpar e alternar", onConfirm: apply })
    else apply()
  }
  const numberField = (field: "sets" | "repetitionMin" | "repetitionMax" | "durationSeconds" | "restSeconds", label: string, min: number, max: number, labelHidden = false, placeholder?: string) =>
    <WorkoutFormField id={`${item.key}-${field}`} path={`${path}.${field}`} label={label} labelHidden={labelHidden} placeholder={placeholder} value={item[field]} onChange={(value) => onChange(item.key, { [field]: value })} errors={errors} disabled={disabled} numeric min={min} max={max} />
  return <article className={`@container min-w-0 space-y-3 rounded-lg border p-3.5 ${item.exercise.isAvailable ? "border-border bg-surface-container-low" : "border-red-500/40 bg-red-500/5"}`}>
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="min-w-0 break-words text-sm font-semibold"><span className="mr-2 font-mono text-xs text-primary-container">{String(index + 1).padStart(2, "0")}</span>{item.exercise.isAvailable ? item.exercise.name : "Exercício indisponível"}</h3>
        {item.exercise.isAvailable && <Button type="button" variant="link" disabled={disabled} className="h-auto p-0 text-xs text-primary-container" onClick={() => onView(item.exercise.id)}>Detalhe</Button>}</div>
        {!item.exercise.isAvailable && <p className="mt-1 text-xs text-red-500">Referência indisponível. Remova ou substitua antes de publicar.</p>}
      </div>
      <div className="flex flex-wrap gap-0.5">
        <WorkoutIconButton label="Substituir exercício" disabled={disabled} onClick={() => onReplace(item.key)}><RefreshCw /></WorkoutIconButton>
        <WorkoutIconButton label="Mover exercício para cima" disabled={disabled || index === 0} onClick={() => onMove(item.key, -1)}><ArrowUp /></WorkoutIconButton>
        <WorkoutIconButton label="Mover exercício para baixo" disabled={disabled || index === total - 1} onClick={() => onMove(item.key, 1)}><ArrowDown /></WorkoutIconButton>
        <WorkoutIconButton label="Duplicar prescrição" disabled={disabled || !canDuplicate || !item.exercise.isAvailable} onClick={() => onDuplicate(item.key)}><Copy /></WorkoutIconButton>
        <WorkoutIconButton label="Remover exercício" disabled={disabled} onClick={() => confirmChange({ title: "Remover exercício?", description: "O exercício e sua prescrição serão removidos deste rascunho.", confirmLabel: "Remover", destructive: true, onConfirm: () => onRemove(item.key) })}><Trash2 /></WorkoutIconButton>
      </div>
    </header>
    {error && <p role="alert" className="text-xs text-red-500">{error}</p>}
    <div className={`grid grid-cols-2 gap-2.5 ${template ? "@xl:grid-cols-3" : "@2xl:grid-cols-4"}`}>
      {numberField("sets", "Séries (1-50)", 1, 50)}
      <div className="flex min-w-0 flex-col gap-1.5"><div className="flex min-h-3.5 flex-wrap items-center justify-between gap-1"><label htmlFor={`${item.key}-${item.mode === "Time" ? "durationSeconds" : "repetitionMin"}`} className="text-[11px] text-on-surface-variant">{item.mode === "Time" ? "Tempo (s)" : "Reps (Mín / Máx)"}</label>
        <Button type="button" variant="link" disabled={disabled} className="h-auto p-0 text-[10px] text-primary-container" aria-label={item.mode === "Time" ? "Alterar prescrição para repetições" : "Alterar prescrição para tempo"} onClick={() => mode(item.mode === "Time" ? "Repetitions" : "Time")}>{item.mode === "Time" ? "Usar Reps" : "Usar Tempo"}</Button></div>
        {item.mode === "Repetitions" && <div className="grid min-w-0 grid-cols-2 gap-1">{numberField("repetitionMin", "Repetições mínimas", 1, 1000, true, "Mín")}{numberField("repetitionMax", "Repetições máximas", 1, 1000, true, "Máx")}</div>}
        {item.mode === "Time" && numberField("durationSeconds", "Tempo em segundos", 1, 86400, true, "Segundos")}
        {errors[`${path}.mode`] && <p className="text-xs text-red-500">{errors[`${path}.mode`]}</p>}
      </div>
      {!template && <>
        <div className="flex min-w-0 flex-col gap-1.5"><label htmlFor={`${item.key}-load`} className="text-[11px] text-on-surface-variant">Carga (opcional)</label>
          <div className="flex min-w-0 gap-1"><Input id={`${item.key}-load`} type="text" inputMode="decimal" placeholder="Vazio" maxLength={12} value={item.loadValue} onChange={(e) => onChange(item.key, { loadValue: e.target.value })} disabled={disabled}
            aria-invalid={Boolean(errors[`${path}.loadValue`])} className={workoutInputStyle} />
          <Select items={units} value={item.loadUnit} disabled={disabled} onValueChange={(value) => onChange(item.key, { loadUnit: value ?? "" })}><SelectTrigger id={`${item.key}-unit`} aria-label="Unidade da carga" className="h-8 w-16 shrink-0 gap-1 border-border px-1.5 text-xs"><SelectValue data-slot="select-value" /></SelectTrigger>
            <SelectContent className="border-border">{units.map((u) => <SelectItem key={u.value} value={u.value}>{u.label}</SelectItem>)}</SelectContent></Select>
          </div>
          {errors[`${path}.loadValue`] && <p className="text-xs text-red-500">{errors[`${path}.loadValue`]}</p>}
        </div>
      </>}
      {numberField("restSeconds", "Descanso (0-3600s)", 0, 3600, false, "Segundos")}
    </div>
    <WorkoutFormField id={`${item.key}-notes`} path={`${path}.notes`} label="Observação técnica" labelHidden placeholder="Observação técnica (até 1000 caracteres)..." multiline value={item.notes} maxLength={1000} onChange={(value) => onChange(item.key, { notes: value })} errors={errors} disabled={disabled} />
    {item.exercise.isAvailable && (item.exercise.sourceAttribution || item.exercise.textAttribution) && <details className="text-xs">
      <summary className="cursor-pointer text-primary-container">Créditos do exercício</summary>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {item.exercise.sourceAttribution && <ExerciseAttributionView compact attribution={item.exercise.sourceAttribution} />}
        {item.exercise.textAttribution && <ExerciseAttributionView compact attribution={item.exercise.textAttribution} />}
      </div>
    </details>}
  </article>
})
