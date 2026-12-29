"use client"

import dynamic from "next/dynamic"
import { Suspense } from "react"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useExerciseScope } from "@/hooks/use-exercise-scope"
import type { ExerciseDetailsContentProps } from "./exercise-details-content"

const ExerciseDetailsContent = dynamic(() => import("./exercise-details-content").then((m) => m.ExerciseDetailsContent))

type Props = ExerciseDetailsContentProps & { onOpenChange: (open: boolean) => void }

function ExerciseDetailsLoading() {
  return <>
    <SheetHeader className="shrink-0 border-b border-border pr-12">
      <SheetTitle className="text-xl">Detalhes do exercício</SheetTitle>
      <SheetDescription>Informações, mídia, origem e licenças do conteúdo.</SheetDescription>
    </SheetHeader>
    <div role="status" aria-label="Carregando exercício" aria-busy="true" className="space-y-4 overflow-y-auto p-4 sm:p-6">
      <Skeleton className="aspect-video w-full" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-20 w-full" />
    </div>
  </>
}

export function ExerciseDetailsSheet(props: Props) {
  const { scopeId } = useExerciseScope()
  return <Sheet open={props.open} onOpenChange={props.onOpenChange}>
    <SheetContent className="gap-0 overflow-hidden border-border data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
      {props.open && props.exerciseId !== null && <Suspense fallback={<ExerciseDetailsLoading />}>
        <ExerciseDetailsContent key={`${scopeId}:${props.exerciseId}`} {...props} />
      </Suspense>}
    </SheetContent>
  </Sheet>
}
