"use client"

import dynamic from "next/dynamic"
import { useState } from "react"
import { Eye, TriangleAlert } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ExerciseAttributionView } from "../../exercises/_components/exercise-attribution"
import type { WorkoutDivision, WorkoutItem, WorkoutTemplateItem } from "@/types/workout"

const ExerciseDetailsSheet = dynamic(() => import("../../exercises/_components/exercise-details-sheet").then((m) => m.ExerciseDetailsSheet))
const libraryState = { search: "", page: 1, scope: "all" as const }
function quantity(value: number | null, suffix: string) { return value === null ? "Não informado" : `${value} ${suffix}` }
function prescription(item: WorkoutTemplateItem) {
  if (item.mode === "Time") return quantity(item.durationSeconds, "s")
  if (item.mode !== "Repetitions" || item.repetitionMin === null) return "Não informado"
  return item.repetitionMax !== null && item.repetitionMax !== item.repetitionMin ? `${item.repetitionMin} a ${item.repetitionMax} rep.` : `${item.repetitionMin} rep.`
}
export function WorkoutPrescription({ divisions }: { divisions: WorkoutDivision<WorkoutTemplateItem | WorkoutItem>[] }) {
  const [exerciseId, setExerciseId] = useState<string | null>(null)
  return <div className="space-y-5">
    {divisions.length === 0 && <p className="border-y border-border py-8 text-center text-sm text-on-surface-variant">Nenhuma divisão cadastrada neste rascunho.</p>}
    {divisions.map((division, divisionIndex) => <section key={division.id} className="min-w-0 border-y border-border">
      <header className="bg-surface-container-low px-4 py-3"><h2 className="break-words font-semibold text-primary-container">{divisionIndex + 1}. {division.name}</h2>
        {division.notes && <p className="mt-1 whitespace-pre-line break-words text-sm text-on-surface-variant">{division.notes}</p>}
      </header>
      {division.items.length === 0 ? <p className="p-5 text-sm text-on-surface-variant">Nenhum exercício nesta divisão.</p>
        : <ol className="divide-y divide-border">{division.items.map((item, index) => <li key={item.id} className="space-y-3 bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3"><span className="pt-1 font-mono text-xs text-primary-container">{String(index + 1).padStart(2, "0")}</span>
              <div className="min-w-0"><h3 className="break-words font-medium">{item.exercise.isAvailable ? item.exercise.name : "Exercício indisponível"}</h3>
                {!item.exercise.isAvailable && <p className="mt-1 flex items-start gap-1.5 text-xs text-error"><TriangleAlert className="size-4 shrink-0" />A prescrição foi preservada. Resolva esta referência antes de publicar uma revisão.</p>}
                {item.notes && <p className="mt-1 whitespace-pre-line break-words text-sm text-on-surface-variant">{item.notes}</p>}
              </div>
            </div>
            {item.exercise.isAvailable && <Button type="button" variant="outline" size="sm" onClick={() => setExerciseId(item.exerciseId)} aria-label={`Ver exercício ${item.exercise.name}`}><Eye />Ver exercício</Button>}
          </div>
          <dl className="grid grid-cols-2 gap-x-5 gap-y-3 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-on-surface-variant">Séries</dt><dd className="mt-1">{item.sets ?? "Não informado"}</dd></div>
            <div><dt className="text-xs text-on-surface-variant">{item.mode === "Time" ? "Tempo" : "Repetições"}</dt><dd className="mt-1">{prescription(item)}</dd></div>
            {"loadValue" in item && <div><dt className="text-xs text-on-surface-variant">Carga</dt><dd className="mt-1">{item.loadValue === null ? "Não informada" : `${item.loadValue.toLocaleString("pt-BR")} ${item.loadUnit ?? ""}`}</dd></div>}
            <div><dt className="text-xs text-on-surface-variant">Descanso</dt><dd className="mt-1">{quantity(item.restSeconds, "s")}</dd></div>
          </dl>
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
