"use client"

import { useEffect, useRef, useState } from "react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { Loader2, RefreshCw, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { exerciseKeys, type ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"
import { appToast } from "@/lib/toast"
import { deleteExercise, ExerciseServiceError } from "@/services/exercises-service"
import type { ExerciseDetails } from "@/types/exercise"

interface Props { exercise: ExerciseDetails; scope: ExerciseQueryScope; onDeleted: () => void; onReload: () => void }

export function ExerciseDeleteDialog({ exercise, scope, onDeleted, onReload }: Props) {
  const [open, setOpen] = useState(false)
  const inFlight = useRef(false)
  const mounted = useRef(true)
  useEffect(() => { mounted.current = true; return () => { mounted.current = false } }, [])
  const client = useQueryClient()
  const mutation = useMutation({
    retry: false,
    meta: { skipGlobalErrorToast: true },
    mutationFn: () => deleteExercise(exercise.id, exercise.exerciseVersion!),
    onSuccess: async () => {
      // Close the selected resource before removing its observed detail cache.
      if (mounted.current) { appToast.success("Exercício excluído"); onDeleted() }
      client.removeQueries({ queryKey: exerciseKeys.detail(scope, exercise.id) })
      client.removeQueries({ queryKey: exerciseKeys.edit(scope, exercise.id) })
      await client.invalidateQueries({ queryKey: exerciseKeys.all(scope) })
    },
  })
  const error = mutation.error
  const status = error instanceof ExerciseServiceError ? error.status : undefined
  const message = status === 409 ? "Este exercício foi alterado. Recarregue os detalhes e confira a nova versão antes de decidir excluir."
    : status === 404 ? "Este exercício não está mais disponível. Recarregue os detalhes."
    : !status || status >= 500 ? "Não foi possível confirmar a exclusão. Recarregue os detalhes antes de tentar novamente."
    : error instanceof Error ? error.message : "Não foi possível excluir o exercício."

  async function confirm() {
    if (inFlight.current || error || !exercise.canDelete || !exercise.exerciseVersion) return
    inFlight.current = true
    try { await mutation.mutateAsync() } catch { /* Reconcile explicitly before another attempt. */ }
    finally { inFlight.current = false }
  }

  return <>
    <Button type="button" variant="destructive" disabled={!exercise.exerciseVersion} onClick={() => setOpen(true)}><Trash2 />Excluir exercício</Button>
    <Dialog open={open} onOpenChange={(next) => { if (!inFlight.current) setOpen(next) }}>
      <DialogContent className="rounded-lg" showCloseButton={!mutation.isPending}>
        <DialogHeader>
          <DialogTitle>Excluir exercício da academia?</DialogTitle>
          <DialogDescription className="break-words">“{exercise.name}” deixará de aparecer na biblioteca da academia. Confirme para continuar.</DialogDescription>
        </DialogHeader>
        {error && <p role="alert" className="break-words p-5 text-sm text-error">{message}</p>}
        <DialogFooter>
          <Button type="button" variant="outline" disabled={mutation.isPending} onClick={() => setOpen(false)}>Cancelar</Button>
          {error ? <Button type="button" variant="outline" onClick={() => { setOpen(false); onReload() }}><RefreshCw />Recarregar detalhes</Button>
            : <Button type="button" variant="destructive" disabled={mutation.isPending} onClick={() => void confirm()}>{mutation.isPending ? <Loader2 className="animate-spin" /> : <Trash2 />}{mutation.isPending ? "Excluindo..." : "Confirmar exclusão"}</Button>}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  </>
}
