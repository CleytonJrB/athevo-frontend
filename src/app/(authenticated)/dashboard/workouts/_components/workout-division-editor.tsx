"use client"

import { BookOpen, ChevronLeft, ChevronRight, Plus, Trash2 } from "lucide-react"
import { useCallback, type SetStateAction } from "react"
import { Button } from "@/components/ui/button"
import { createIdempotencyKey as createLocalKey } from "@/lib/idempotency-key"
import { blankDivision, moveWorkoutEntry, type DivisionForm, type PrescriptionForm, type WorkoutFormErrors } from "@/lib/workouts/workout-form"
import { WorkoutFormField, WorkoutIconButton } from "./workout-form-fields"
import { WorkoutItemEditor } from "./workout-item-editor"
import type { ConfirmWorkoutChange } from "./workout-confirm-dialog"

export function WorkoutDivisionEditor({ divisions, selected, onSelect, onChange, template, disabled, errors, onLibrary, onView, confirmChange }: {
  divisions: DivisionForm[]; selected: string; onSelect: (key: string) => void; onChange: (next: SetStateAction<DivisionForm[]>) => void
  template: boolean; disabled: boolean; errors: WorkoutFormErrors; onLibrary: (replaceKey?: string) => void; onView: (id: string) => void
  confirmChange: ConfirmWorkoutChange
}) {
  const index = Math.max(0, divisions.findIndex((d) => d.key === selected))
  const division = divisions[index]
  const count = divisions.reduce((n, d) => n + d.items.length, 0)
  function update(patch: Partial<DivisionForm>) { onChange(divisions.map((d) => d.key === division.key ? { ...d, ...patch } : d)) }
  const divisionKey = division?.key
  const itemChange = useCallback((key: string, patch: Partial<PrescriptionForm>) => {
    onChange((old) => old.map((d) => d.key !== divisionKey ? d : { ...d, items: d.items.map((i) => i.key === key ? { ...i, ...patch } : i) }))
  }, [divisionKey, onChange])
  const itemMove = useCallback((key: string, delta: number) => {
    onChange((old) => old.map((d) => { const index = d.items.findIndex((i) => i.key === key); return d.key !== divisionKey ? d : { ...d, items: moveWorkoutEntry(d.items, index, index + delta) } }))
  }, [divisionKey, onChange])
  const itemRemove = useCallback((key: string) => {
    onChange((old) => old.map((d) => d.key !== divisionKey ? d : { ...d, items: d.items.filter((i) => i.key !== key) }))
  }, [divisionKey, onChange])
  const itemDuplicate = useCallback((key: string) => {
    const newKey = createLocalKey()
    onChange((old) => {
      if (old.reduce((n, d) => n + d.items.length, 0) >= 200) return old
      return old.map((d) => {
        if (d.key !== divisionKey || d.items.length >= 50) return d
        const at = d.items.findIndex((i) => i.key === key); const original = d.items[at]
        if (!original?.exercise.isAvailable) return d
        const items = [...d.items]; items.splice(at + 1, 0, { ...original, key: newKey, id: undefined }); return { ...d, items }
      })
    })
  }, [divisionKey, onChange])
  const series = division?.items.every((item) => /^\d+$/.test(item.sets) && Number(item.sets) >= 1 && Number(item.sets) <= 50)
    ? `${division.items.reduce((n, item) => n + Number(item.sets), 0)} série(s)` : "Séries não informadas"
  return <section className="flex min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-surface" aria-label="Divisões e prescrições">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border p-3 lg:hidden"><span className="text-xs text-on-surface-variant">Divisão ativa</span>
      <Button type="button" size="sm" variant="outline" disabled={disabled || !division || division.items.length >= 50 || count >= 200} onClick={() => onLibrary()} className="text-xs text-primary-container"><BookOpen />Abrir Biblioteca</Button></div>
    <div className="flex min-w-0 items-center justify-between gap-2 border-b border-border px-4 pt-3">
      <nav aria-label="Selecionar divisão" className="sidebar-scrollbar flex min-w-0 gap-1 overflow-x-auto overscroll-x-contain [color-scheme:dark]">{divisions.map((d, di) => <button key={d.key} type="button" disabled={disabled} aria-current={division?.key === d.key ? "true" : undefined}
        className={`max-w-44 shrink-0 truncate border-b-2 px-3 py-2 text-xs focus-visible:outline-2 focus-visible:outline-primary-container ${division?.key === d.key ? "border-primary-container font-semibold text-primary-container" : "border-transparent text-on-surface-variant"}`} onClick={() => onSelect(d.key)}>
        {d.name || `Divisão ${di + 1}`}{Object.keys(errors).some((p) => p.startsWith(`divisions[${di}]`)) ? " · !" : ""}</button>)}</nav>
      <Button type="button" size="xs" variant="outline" className="mb-1.5 text-[11px] text-on-surface-variant" disabled={disabled || divisions.length >= 14} onClick={() => { const next = blankDivision(); onChange([...divisions, next]); onSelect(next.key) }}><Plus />Nova divisão</Button>
    </div>
    {errors.divisions && <p role="alert" className="px-4 py-2 text-xs text-red-500">{errors.divisions}</p>}
    {!division ? <div className="py-12 text-center text-xs text-on-surface-variant">Nenhuma divisão adicionada.</div> : <>
      <div className="space-y-2 border-b border-border bg-surface-container-low px-4 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0 flex-1 sm:max-w-52"><WorkoutFormField id={`division-${division.key}`} path={`divisions[${index}].name`} label="Nome da divisão" labelHidden placeholder="Nome da divisão" value={division.name} onChange={(name) => update({ name })} maxLength={100} errors={errors} disabled={disabled} /></div>
        <div className="flex gap-1">
          <WorkoutIconButton label="Mover divisão para antes" disabled={disabled || index === 0} onClick={() => onChange(moveWorkoutEntry(divisions, index, index - 1))}><ChevronLeft /></WorkoutIconButton>
          <WorkoutIconButton label="Mover divisão para depois" disabled={disabled || index === divisions.length - 1} onClick={() => onChange(moveWorkoutEntry(divisions, index, index + 1))}><ChevronRight /></WorkoutIconButton>
          <WorkoutIconButton label="Remover divisão" disabled={disabled} onClick={() => confirmChange({ title: "Remover divisão?", description: "Esta divisão e todas as prescrições dela serão removidas do rascunho.", confirmLabel: "Remover divisão", destructive: true, onConfirm: () => onChange(divisions.filter((d) => d.key !== division.key)) })}><Trash2 /></WorkoutIconButton>
        </div>
      </div>
      <WorkoutFormField id={`division-notes-${division.key}`} path={`divisions[${index}].notes`} label="Observações da divisão" labelHidden placeholder="Observação da divisão (até 1000 caracteres)..." value={division.notes} onChange={(notes) => update({ notes })} errors={errors} maxLength={1000} disabled={disabled} multiline />
      </div>
      {errors[`divisions[${index}].items`] && <p role="alert" className="px-4 py-2 text-xs text-red-500">{errors[`divisions[${index}].items`]}</p>}
      <div className="space-y-3 p-4">{division.items.map((item, ii) => <WorkoutItemEditor key={item.key} item={item} index={ii} total={division.items.length} path={`divisions[${index}].items[${ii}]`}
        template={template} disabled={disabled} canDuplicate={division.items.length < 50 && count < 200} errors={errors} onChange={itemChange}
        onMove={itemMove} onDuplicate={itemDuplicate} onRemove={itemRemove} onReplace={onLibrary} onView={onView} confirmChange={confirmChange} />)}</div>
      {division.items.length === 0 && <p className="py-10 text-center text-xs text-on-surface-variant">Nenhum exercício nesta divisão.</p>}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-surface-container-low px-4 py-3 text-[11px] text-on-surface-variant"><span className="font-mono">{division.items.length}/50 na divisão · {count}/200 na ficha · {series}</span><span>Salvamento manual</span></div>
    </>}
  </section>
}
