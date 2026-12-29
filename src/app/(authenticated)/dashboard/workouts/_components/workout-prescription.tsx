"use client"

import { useState } from "react"
import { Eye, TriangleAlert } from "lucide-react"
import { WorkoutIconButton } from "./workout-form-fields"
import { ExerciseAttributionView } from "../../exercises/_components/exercise-attribution"
import { ExerciseDetailsSheet } from "../../exercises/_components/exercise-details-sheet"
import type { WorkoutDivision, WorkoutItem, WorkoutTemplateItem } from "@/types/workout"

const libraryState = { search: "", page: 1, scope: "all" as const }
function quantity(value: number | null, suffix: string) { return value === null ? "Não informado" : `${value} ${suffix}` }
function prescription(item: WorkoutTemplateItem) {
  if (item.mode === "Time") return quantity(item.durationSeconds, "s")
  if (item.mode !== "Repetitions" || item.repetitionMin === null) return "Não informado"
  return item.repetitionMax !== null && item.repetitionMax !== item.repetitionMin ? `${item.repetitionMin} a ${item.repetitionMax} rep.` : `${item.repetitionMin} rep.`
}
export function WorkoutPrescription({ divisions, ownStudent = false }: { divisions: WorkoutDivision<WorkoutTemplateItem | WorkoutItem>[]; ownStudent?: boolean }) {
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  return <div className="space-y-4">
    {divisions.length === 0 && <p className="border-y border-border py-8 text-center text-sm text-on-surface-variant">{ownStudent ? "Nenhuma divisão disponível neste treino." : "Nenhuma divisão cadastrada neste rascunho."}</p>}
    {divisions.map((division) => <section key={division.id} className="min-w-0 overflow-hidden rounded-lg border border-border bg-surface">
      <header className="border-b border-border bg-surface-container-low px-4 py-2.5"><h2 className="break-words text-sm font-semibold text-primary-container">{division.name}</h2>
        {division.notes && <p className="mt-1 whitespace-pre-line break-words text-xs text-on-surface-variant">{division.notes}</p>}
      </header>
      {division.items.length === 0 ? <p className="p-5 text-sm text-on-surface-variant">Nenhum exercício nesta divisão.</p>
        : <ol className="divide-y divide-border">{division.items.map((item, index) => <li key={item.id} className="space-y-2 p-3.5 text-xs">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 flex-1 items-start gap-3"><span className="pt-1 font-mono text-xs text-primary-container">{String(index + 1).padStart(2, "0")}</span>
              <div className="min-w-0"><h3 className="break-words font-medium">{item.exercise.isAvailable ? item.exercise.name : "Exercício indisponível"}</h3>
                {!item.exercise.isAvailable && <p className="mt-1 flex items-start gap-1.5 text-xs text-red-500"><TriangleAlert className="size-4 shrink-0" />{ownStudent ? "Este exercício não está disponível. Consulte seu professor antes de realizá-lo." : "A prescrição foi preservada. Resolva esta referência antes de publicar uma revisão."}</p>}
                {item.notes && <p className="mt-1 whitespace-pre-line break-words text-xs text-on-surface-variant">{item.notes}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 pl-6 font-mono text-on-surface-variant sm:justify-end sm:pl-0">
              <span aria-label="Séries e repetições ou tempo">{item.sets === null ? "Séries não informadas" : `${item.sets}x`} {prescription(item)}</span>
              {"loadValue" in item && item.loadValue !== null && <span aria-label="Carga">{item.loadValue.toLocaleString("pt-BR")} {item.loadUnit ?? ""}</span>}
              <span>Desc: {quantity(item.restSeconds, "s")}</span>
              {item.exercise.isAvailable && <WorkoutIconButton label={`Ver exercício ${item.exercise.name}`} onClick={() => setExerciseId(item.exerciseId)}><Eye /></WorkoutIconButton>}
            </div>
          </div>
          {item.exercise.isAvailable && (item.exercise.sourceAttribution || item.exercise.textAttribution) && <details className="border-t border-border pt-2 text-xs">
            <summary className="cursor-pointer text-primary-container">Créditos do exercício</summary>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {item.exercise.sourceAttribution && <ExerciseAttributionView compact attribution={item.exercise.sourceAttribution} />}
              {item.exercise.textAttribution && <ExerciseAttributionView compact attribution={item.exercise.textAttribution} />}
            </div>
          </details>}
        </li>)}</ol>}
    </section>)}
    {exerciseId && <ExerciseDetailsSheet readOnly exerciseId={exerciseId} open onOpenChange={(open) => { if (!open) setExerciseId(null) }} libraryState={libraryState} onDeleted={() => {}} />}
  </div>
}
