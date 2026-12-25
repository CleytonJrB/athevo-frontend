"use client"

import { useQuery } from "@tanstack/react-query"
import { useSearchParams } from "next/navigation"
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useExerciseScope } from "@/hooks/use-exercise-scope"
import { exerciseKeys } from "@/lib/exercises/exercise-query-keys"
import { exerciseLibraryHref, readExerciseLibraryState } from "@/lib/exercises/exercise-navigation"
import { ExerciseServiceError, getExerciseEdit, listExercises } from "@/services/exercises-service"
import { ExerciseForm } from "./exercise-form"

export function ExerciseEditor({ exerciseId }: { exerciseId?: string }) {
  const { scope, ready, loading, scopeId } = useExerciseScope()
  const params = useSearchParams()
  const state = readExerciseLibraryState(params)
  const access = useQuery({
    queryKey: [...exerciseKeys.all(scope), "create-access"],
    queryFn: ({ signal }) => listExercises({ page: 1, pageSize: 1, isCustom: true, languageCode: "pt-BR" }, signal),
    enabled: ready && !exerciseId,
    staleTime: 0, retry: false, refetchOnWindowFocus: false,
    meta: { skipGlobalErrorToast: true },
  })
  const edit = useQuery({
    queryKey: exerciseKeys.edit(scope, exerciseId ?? ""),
    queryFn: ({ signal }) => getExerciseEdit(exerciseId!, signal),
    enabled: ready && Boolean(exerciseId),
    staleTime: 0, retry: false, refetchOnWindowFocus: false, refetchOnReconnect: false,
    meta: { skipGlobalErrorToast: true },
  })
  const active = exerciseId ? edit : access
  if (loading || (ready && active.isPending)) return <ExerciseEditorLoading />
  const error = active.error
  const denied = !ready || (error instanceof ExerciseServiceError && [401, 403].includes(error.status ?? 0))
    || (!active.isError && (exerciseId ? edit.data?.canEdit !== true : access.data?.canCreate !== true))
  if (denied || active.isError || !active.data) {
    const notFound = error instanceof ExerciseServiceError && error.status === 404
    return <div className="mx-auto w-full max-w-3xl space-y-6">
      <Button href={exerciseLibraryHref(state)} variant="link" className="p-0 text-on-surface-variant"><ArrowLeft />Voltar para Biblioteca de Exercícios</Button>
      <div role="alert" className="flex min-h-64 flex-col items-center justify-center gap-4 rounded-lg border border-outline-variant bg-surface-container-low p-6 text-center">
        <AlertCircle className="size-8 text-on-surface-variant" />
        <h1 className="text-xl font-semibold">{denied ? "Acesso indisponível" : notFound ? "Exercício não encontrado" : "Não foi possível carregar os dados"}</h1>
        <p className="max-w-md text-sm text-on-surface-variant">{denied ? "Seu acesso a esta operação está indisponível. Confira suas permissões e o acesso à academia." : notFound ? "O exercício não está disponível nesta academia." : "Verifique sua conexão e tente novamente."}</p>
        {!denied && !notFound && <Button type="button" variant="outline" onClick={() => void active.refetch()}><RefreshCw />Tentar novamente</Button>}
      </div>
    </div>
  }
  return <ExerciseForm key={`${scopeId}:${exerciseId ?? "new"}`} scope={scope} initial={exerciseId ? edit.data : undefined} libraryState={state} />
}

export function ExerciseEditorLoading() {
  return <div role="status" aria-label="Carregando exercício" className="mx-auto w-full max-w-3xl space-y-6">
    <Skeleton className="h-5 w-60 max-w-full" /><Skeleton className="h-8 w-48" />
    {[0, 1, 2].map((item) => <div key={item} className="space-y-5 rounded-lg border border-outline-variant p-6"><Skeleton className="h-5 w-44" /><Skeleton className="h-10 w-full" /><Skeleton className="h-24 w-full" /></div>)}
  </div>
}
