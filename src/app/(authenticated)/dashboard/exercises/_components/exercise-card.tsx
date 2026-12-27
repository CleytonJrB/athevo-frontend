import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ExerciseListItem } from "@/types/exercise"
import { exercisePreviewUrl } from "@/lib/exercises/exercise-media"
import { ExerciseMediaPreview } from "./exercise-media-preview"
import { ExerciseAttributionView } from "./exercise-attribution"

interface Props { exercise: ExerciseListItem; onSelect: (exercise: ExerciseListItem) => void }

export function ExerciseCard({ exercise, onSelect }: Props) {
  const muscles = exercise.primaryMuscles.map((item) => item.name).join(", ")
  const equipment = exercise.equipment.map((item) => item.name).join(", ")
  return <article className="flex min-h-52 min-w-0 flex-col rounded-lg border border-outline-variant bg-surface-container-low p-4 transition-colors hover:border-outline">
    <div className="flex items-start gap-3">
      <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-surface-container">
        <ExerciseMediaPreview key={exercise.primaryMedia?.id ?? "empty"} media={exercise.primaryMedia} name={exercise.name} />
      </div>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className={cn("rounded border px-1.5 py-0.5", exercise.isCustom ? "border-primary-container/40 bg-primary-container/10 text-primary-container" : "border-border text-on-surface-variant")}>{exercise.isCustom ? "Da academia" : "Catálogo"}</span>
          <span className="break-words text-on-surface-variant">{exercise.category?.name ?? "Sem categoria"}</span>
        </div>
        <h2 className="break-words text-sm font-semibold leading-5 text-on-surface">{exercise.name}</h2>
      </div>
    </div>
    <dl className="mt-3 space-y-1 border-t border-border pt-2 text-xs leading-5">
      <div className="break-words"><dt className="inline font-medium">Músculos: </dt><dd className="inline text-on-surface-variant">{muscles || "Não informados"}</dd></div>
      <div className="break-words"><dt className="inline font-medium">Equipamentos: </dt><dd className="inline text-on-surface-variant">{equipment || "Não informados"}</dd></div>
    </dl>
    {exercisePreviewUrl(exercise.primaryMedia) && exercise.primaryMedia?.attribution && <div className="mt-3 border-t border-border pt-2"><ExerciseAttributionView attribution={exercise.primaryMedia.attribution} compact /></div>}
    <div className="mt-auto flex justify-end pt-4">
      <Button type="button" size="sm" variant="outline" className="h-8 text-xs" onClick={() => onSelect(exercise)}>Ver exercício<ArrowRight aria-hidden="true" className="size-3.5" /></Button>
    </div>
  </article>
}

export function ExerciseCardSkeleton() {
  return <div className="min-h-52 space-y-3 rounded-lg border border-outline-variant bg-surface-container-low p-4">
    <div className="flex gap-3"><Skeleton className="size-16 shrink-0" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-5 w-full" /></div></div>
    <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="ml-auto h-8 w-28" />
  </div>
}
