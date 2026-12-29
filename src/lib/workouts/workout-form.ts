import type { WorkoutContentInput, WorkoutDraftInput, WorkoutExercise, WorkoutItem, WorkoutRevision, WorkoutTemplateDetail, WorkoutTemplateItem } from "@/types/workout"
import { createIdempotencyKey as createLocalKey } from "@/lib/idempotency-key"

export interface PrescriptionForm {
  key: string; id?: string; exercise: WorkoutExercise; mode: "Repetitions" | "Time"
  sets: string; repetitionMin: string; repetitionMax: string; durationSeconds: string; restSeconds: string
  loadValue: string; loadUnit: string; notes: string
}
export interface DivisionForm { key: string; id?: string; name: string; notes: string; items: PrescriptionForm[] }
export interface WorkoutFormState {
  name: string; objective: string; weeklySessions: string; notes: string; endsOn: string
  studentTenantUserId: string; divisions: DivisionForm[]
}
export type WorkoutFormErrors = Record<string, string>
const raw = (value: number | null) => value === null ? "" : String(value)
const number = (value: string) => value === "" ? null : Number(value.replace(",", "."))
const text = (value: string) => value.trim() || null
export function blankPrescription(exercise: WorkoutExercise): PrescriptionForm {
  return { key: createLocalKey(), exercise, mode: "Repetitions", sets: "", repetitionMin: "", repetitionMax: "", durationSeconds: "", restSeconds: "", loadValue: "", loadUnit: "", notes: "" }
}
export function blankDivision(): DivisionForm { return { key: createLocalKey(), name: "", notes: "", items: [] } }
export function workoutFormState(initial?: WorkoutRevision | WorkoutTemplateDetail): WorkoutFormState {
  if (!initial) return { name: "", objective: "", weeklySessions: "", notes: "", endsOn: "", studentTenantUserId: "", divisions: [] }
  const header = "revision" in initial ? initial.revision : initial
  return { name: header.name, objective: header.objective ?? "", weeklySessions: raw(header.weeklySessions), notes: initial.notes ?? "",
    endsOn: "revision" in initial ? initial.revision.endsOn ?? "" : "", studentTenantUserId: "student" in initial ? initial.student.tenantUserId : "",
    divisions: initial.divisions.map((d) => ({ key: d.id, id: d.id, name: d.name, notes: d.notes ?? "", items: d.items.map((i: WorkoutTemplateItem | WorkoutItem) => ({
      key: i.id, id: i.id, exercise: i.exercise, mode: i.mode ?? "Repetitions", sets: raw(i.sets), repetitionMin: raw(i.repetitionMin), repetitionMax: raw(i.repetitionMax),
      durationSeconds: raw(i.durationSeconds), restSeconds: raw(i.restSeconds), loadValue: "loadValue" in i ? raw(i.loadValue) : "", loadUnit: "loadUnit" in i ? i.loadUnit ?? "" : "", notes: i.notes ?? "",
    })) })) }
}
export function moveWorkoutEntry<T>(items: T[], from: number, to: number): T[] {
  if (from < 0 || from >= items.length || to < 0 || to >= items.length || from === to) return items
  const next = [...items]; const [item] = next.splice(from, 1); next.splice(to, 0, item); return next
}
export function validateWorkoutForm(form: WorkoutFormState, template: boolean): WorkoutFormErrors {
  const errors: WorkoutFormErrors = {}
  function checkText(value: string, path: string, label: string, max: number, min = 0) {
    const length = value.trim().length
    if (length === 0 && min > 0) errors[path] = `Informe ${label}.`
    else if (length < min) errors[path] = `Use pelo menos ${min} caracteres.`
    else if (length > max) errors[path] = `Use no máximo ${max} caracteres.`
    else if (/[<>]/.test(value)) errors[path] = "Remova os sinais < e > deste campo."
  }
  function checkNumber(value: string, path: string, min: number, max: number, required = false, decimal = false) {
    if (!value && !required) return
    if (!value || !(decimal ? /^\d+(?:[.,]\d{1,2})?$/ : /^\d+$/).test(value) || Number(value.replace(",", ".")) < min || Number(value.replace(",", ".")) > max)
      errors[path] = `Informe ${decimal ? "um valor com até duas casas" : "um inteiro"} entre ${min} e ${max}.`
  }
  checkText(form.name, "name", template ? "o nome do Template" : "o nome da ficha", 200, 2)
  checkText(form.objective, "objective", "o objetivo", 200, template ? 1 : 0); checkText(form.notes, "notes", "as observações gerais", 2000)
  checkNumber(form.weeklySessions, "weeklySessions", 1, 14, template)
  if (!template && !form.studentTenantUserId) errors.studentTenantUserId = "Selecione um aluno elegível."
  if (!template && form.endsOn) {
    const date = new Date(`${form.endsOn}T00:00:00Z`)
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.endsOn) || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== form.endsOn) errors.endsOn = "Informe uma data final válida."
  }
  if (form.divisions.length > 14 || template && !form.divisions.length) errors.divisions = "Informe até 14 divisões; o Template exige ao menos uma."
  if (form.divisions.reduce((n, d) => n + d.items.length, 0) > 200) errors.divisions = "O limite da ficha é de 200 exercícios."
  form.divisions.forEach((d, di) => {
    const path = `divisions[${di}]`
    checkText(d.name, `${path}.name`, "o nome da divisão", 100, 1); checkText(d.notes, `${path}.notes`, "as observações da divisão", 1000)
    if (d.items.length > 50 || template && !d.items.length) errors[`${path}.items`] = "Cada divisão aceita até 50 exercícios; o Template não permite divisão vazia."
    d.items.forEach((i, ii) => {
      const p = `${path}.items[${ii}]`
      if (template && !i.exercise.isAvailable) errors[`${p}.exerciseId`] = "Remova ou substitua o exercício indisponível."
      if (template && !i.mode) errors[`${p}.mode`] = "Selecione o modo de prescrição."
      checkText(i.notes, `${p}.notes`, "a observação técnica", 1000)
      checkNumber(i.sets, `${p}.sets`, 1, 50, template); checkNumber(i.restSeconds, `${p}.restSeconds`, 0, 3600, template)
      if (i.mode === "Repetitions") {
        checkNumber(i.repetitionMin, `${p}.repetitionMin`, 1, 1000, template); checkNumber(i.repetitionMax, `${p}.repetitionMax`, 1, 1000, template)
        if (i.repetitionMin && i.repetitionMax && Number(i.repetitionMin) > Number(i.repetitionMax)) errors[`${p}.repetitionMax`] = "O máximo deve ser maior ou igual ao mínimo."
      }
      if (i.mode === "Time") checkNumber(i.durationSeconds, `${p}.durationSeconds`, 1, 86400, template)
      if (!template) {
        checkNumber(i.loadValue, `${p}.loadValue`, 0, 10000, false, true)
        if (Boolean(i.loadValue) !== Boolean(i.loadUnit)) errors[`${p}.loadValue`] = "Preencha carga e unidade juntas, ou deixe ambas vazias."
      }
    })
  })
  return errors
}
export function workoutContent(form: WorkoutFormState, template: true): WorkoutContentInput
export function workoutContent(form: WorkoutFormState, template: false): WorkoutDraftInput
export function workoutContent(form: WorkoutFormState, template: boolean): WorkoutContentInput | WorkoutDraftInput {
  return { name: form.name.trim(), objective: text(form.objective), weeklySessions: number(form.weeklySessions), notes: text(form.notes),
    ...(!template ? { endsOn: form.endsOn || null } : {}), divisions: form.divisions.map((d) => ({ ...(d.id ? { id: d.id } : {}), name: d.name.trim(), notes: text(d.notes),
      items: d.items.map((i) => ({ ...(i.id ? { id: i.id } : {}), exerciseId: i.exercise.id, mode: i.mode || null, sets: number(i.sets),
        repetitionMin: i.mode === "Repetitions" ? number(i.repetitionMin) : null, repetitionMax: i.mode === "Repetitions" ? number(i.repetitionMax) : null,
        durationSeconds: i.mode === "Time" ? number(i.durationSeconds) : null, restSeconds: number(i.restSeconds), notes: text(i.notes),
        ...(!template ? { loadValue: number(i.loadValue), loadUnit: i.loadUnit || null } : {}) })) })) }
}
