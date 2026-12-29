"use client"

import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface WorkoutConfirmation {
  title: string; description: string; confirmLabel: string; destructive?: boolean; onConfirm: () => void
}
export type ConfirmWorkoutChange = (request: WorkoutConfirmation) => void

export function WorkoutConfirmDialog({ request, onClose }: { request: WorkoutConfirmation | null; onClose: () => void }) {
  return <Dialog open={Boolean(request)} onOpenChange={(open) => { if (!open) onClose() }}>
    <DialogContent className="rounded-lg">
      <DialogHeader><DialogTitle>{request?.title}</DialogTitle><DialogDescription>{request?.description}</DialogDescription></DialogHeader>
      <DialogFooter><Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
        <Button type="button" variant={request?.destructive ? "destructive" : "default"} onClick={() => { request?.onConfirm(); onClose() }}>{request?.confirmLabel}</Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
}
