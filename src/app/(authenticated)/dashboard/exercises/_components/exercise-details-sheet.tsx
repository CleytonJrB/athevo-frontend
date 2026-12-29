"use client"

import Link from "next/link"
import { useQuery } from "@tanstack/react-query"
import { Pencil, RefreshCw, ShieldCheck } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { useExerciseScope } from "@/hooks/use-exercise-scope"
import { exerciseKeys } from "@/lib/exercises/exercise-query-keys"
import { exerciseLibrarySearch, type ExerciseLibraryState } from "@/lib/exercises/exercise-navigation"
import { getExerciseDetails, ExerciseServiceError } from "@/services/exercises-service"
import type { ExerciseReference } from "@/types/exercise"
import { ExerciseAttributionView } from "./exercise-attribution"
import { ExerciseDeleteDialog } from "./exercise-delete-dialog"
import { ExerciseMediaGallery } from "./exercise-media-gallery"

interface Props {
  readOnly?: boolean
  exerciseId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  libraryState: ExerciseLibraryState
  onDeleted: () => void
}

function ReferenceGroup({ title, items }: { title: string; items: ExerciseReference[] }) {
  return <section className="min-w-0 space-y-2">
    <h3 className="text-xs font-semibold uppercase text-on-surface-variant">{title}</h3>
    {items.length ? <ul className="flex flex-wrap gap-2">{items.map((item) => <li key={item.id} className="max-w-full break-words rounded border border-border bg-surface-container px-2 py-1 text-xs">{item.name}</li>)}</ul>
      : <p className="text-sm text-on-surface-variant">Não informados.</p>}
  </section>
}

export function ExerciseDetailsSheet(props: Props) {
  const { scopeId } = useExerciseScope()
  return <ExerciseDetailsBody key={`${scopeId}:${props.exerciseId}`} {...props} />
}

function ExerciseDetailsBody({ exerciseId, open, onOpenChange, libraryState, onDeleted, readOnly = false }: Props) {
  const { scope, ready } = useExerciseScope()
  const query = useQuery({
    queryKey: exerciseKeys.detail(scope, exerciseId),
    queryFn: ({ signal }) => getExerciseDetails(exerciseId!, signal),
    enabled: ready && open && exerciseId !== null,
    retry: false,
    staleTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    meta: { skipGlobalErrorToast: true },
  })
  const exercise = ready && !query.isError && (!readOnly || !query.isFetching && query.fetchStatus !== "paused") ? query.data : undefined
  const writable = !readOnly && exercise?.isCustom && !exercise.isGlobal && !query.isFetching
  const errorStatus = query.error instanceof ExerciseServiceError ? query.error.status : undefined

  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent className="gap-0 overflow-hidden border-border data-[side=right]:w-full data-[side=right]:sm:max-w-2xl">
      <SheetHeader className="shrink-0 border-b border-border pr-12">
        <SheetTitle className="break-words text-xl">{exercise?.name ?? "Detalhes do exercício"}</SheetTitle>
        <SheetDescription>Informações, mídia, origem e licenças do conteúdo.</SheetDescription>
      </SheetHeader>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
        {!ready || (query.isPending && query.fetchStatus !== "paused") || (readOnly && query.isFetching) ? <div className="space-y-4" aria-label="Carregando exercício"><Skeleton className="aspect-video w-full" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-20 w-full" /></div>
          : !exercise ? <div role="alert" className="flex min-h-64 flex-col items-center justify-center text-center">
            <p className="font-medium">{errorStatus === 404 ? "Exercício não encontrado" : "Detalhes indisponíveis"}</p>
            <p className="mt-2 text-sm text-on-surface-variant">{query.error instanceof Error ? query.error.message : "Não foi possível carregar este exercício."}</p>
            <Button type="button" variant="outline" disabled={query.isFetching} className="mt-4" onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? "animate-spin" : ""} />Tentar novamente</Button>
          </div> : <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded border border-border bg-surface-container px-2 py-1">{exercise.isCustom ? "Da academia" : "Catálogo · Somente leitura"}</span>
              <span className="break-words text-on-surface-variant">{exercise.category?.name || "Sem categoria"}</span>
            </div>
            {writable && <div className="flex flex-wrap gap-2">
              {exercise.canEdit && <Button href={`/dashboard/exercises/${exercise.id}/edit${exerciseLibrarySearch(libraryState)}`} variant="outline"><Pencil />Editar exercício</Button>}
              {exercise.canDelete && <ExerciseDeleteDialog key={`${exercise.id}:${exercise.exerciseVersion}`} exercise={exercise} scope={scope} onDeleted={onDeleted} onReload={() => void query.refetch()} />}
            </div>}
            <ExerciseMediaGallery key={`${exercise.id}:${exercise.media.map((item) => item.id).join(",")}`} media={exercise.media} name={exercise.name} />
            <div className="grid gap-5 border-y border-border py-5 sm:grid-cols-2">
              <ReferenceGroup title="Músculos principais" items={exercise.muscles.filter((item) => item.role === 1)} />
              <ReferenceGroup title="Músculos secundários" items={exercise.muscles.filter((item) => item.role === 2)} />
            </div>
            <ReferenceGroup title="Equipamentos" items={exercise.equipment} />
            <section className="space-y-2">
              <h3 className="font-semibold">Descrição e orientações</h3>
              <p className="whitespace-pre-line break-words leading-6">{exercise.description || "Descrição não informada."}</p>
            </section>
            <section className="space-y-4 border-t border-border pt-5">
              <h3 className="flex items-center gap-2 font-semibold"><ShieldCheck className="size-4 text-primary-container" />Origem, créditos e licenças</h3>
              <p className="break-words text-xs text-on-surface-variant">Fonte: {exercise.source || (exercise.isCustom ? "Academia" : "Não informada.")}</p>
              {exercise.sourceAttribution && <p className="whitespace-pre-line break-words text-xs text-on-surface-variant">{exercise.sourceAttribution}</p>}
              {exercise.attribution && <ExerciseAttributionView attribution={exercise.attribution} />}
              {exercise.translations.map((translation) => <div key={translation.languageCode} className="space-y-2 border-l-2 border-border pl-3">
                <h4 className="break-words text-sm font-medium">{translation.languageCode} · {translation.name}</h4>
                {translation.attribution && <ExerciseAttributionView attribution={translation.attribution} />}
              </div>)}
              <Link href="/fontes-e-licencas" className="inline-block text-xs text-primary-container hover:underline">Fontes e licenças</Link>
            </section>
          </div>}
      </div>
    </SheetContent>
  </Sheet>
}
