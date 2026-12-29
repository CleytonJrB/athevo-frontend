"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { workoutKeys, type WorkoutScope } from "@/lib/workouts/workout-query-keys"
import { getWorkoutTemplate, listWorkoutTemplates } from "@/services/workouts-service"
import type { WorkoutWriteResult } from "@/types/workout"
import { WorkoutTemplateActions } from "./workout-actions"
import { WorkoutError } from "./workout-state"

export function WorkoutTemplateStarter({ scope, disabled, confirmDiscard, onCreated, onVerify }: {
  scope: WorkoutScope; disabled: boolean; confirmDiscard: () => boolean; onCreated: (result: WorkoutWriteResult) => void; onVerify: (studentId?: string) => void
}) {
  const [id, setId] = useState("")

  const model = useQuery({
    queryKey: [...workoutKeys.all(scope), "template-starter", id], queryFn: ({ signal }) => getWorkoutTemplate(id, signal),
    enabled: Boolean(id) && !disabled, retry: false, staleTime: 0, gcTime: 0, refetchOnWindowFocus: false, refetchOnReconnect: false, meta: { skipGlobalErrorToast: true }
  })

  return (
    <details className="border-b border-border py-4">
      <summary className="cursor-pointer text-sm font-medium">Criar a partir de um Template</summary>

      <div className="mt-4 flex flex-col gap-3">
        <AsyncPaginatedSelect
          id="workout-template-source"
          value={id}
          onChange={setId}
          enabled={!disabled}
          queryKey={[...workoutKeys.all(scope), "template-selector"]}
          triggerClassName="border-border" popupClassName="border-border"
          placeholder="Selecione um Template" emptyOptionLabel="Nenhum Template selecionado" selectedValueFallback="Template selecionado"
          searchPlaceholder="Buscar por nome ou objetivo..." searchAriaLabel="Buscar Template" listAriaLabel="Templates da academia"
          emptyResultsLabel="Nenhum Template disponível." loadingLabel="Carregando Templates..." loadPage={async (page, search, signal) => {
            const data = await listWorkoutTemplates({ page, pageSize: 10, search }, signal)
            return { items: data.items.map((item) => ({ value: item.id, label: item.name })), hasMore: page * data.pageSize < data.totalCount }
          }} />

        {id && (model.isError || model.fetchStatus === "paused") ? <WorkoutError error={model.error} paused={model.fetchStatus === "paused"} onRetry={() => void model.refetch()} />
          : id && model.isPending ? <p role="status" className="text-sm text-on-surface-variant">Carregando Template...</p>
            : model.data && <WorkoutTemplateActions model={model.data} showDelete={false} beforeInstantiate={confirmDiscard} disabled={disabled || model.isFetching}
              onDone={(_, result) => { if (result) onCreated(result) }} onVerify={onVerify} />}
      </div>
    </details>
  )
}
