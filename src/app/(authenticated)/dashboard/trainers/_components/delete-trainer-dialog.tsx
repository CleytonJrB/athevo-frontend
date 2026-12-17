import { LoaderCircle, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { Trainer } from "@/types/trainer"

interface DeleteTrainerDialogProps {
  deleting: boolean
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
  trainer: Trainer | null
}

export function DeleteTrainerDialog({ deleting, onConfirm, onOpenChange, trainer }: DeleteTrainerDialogProps) {
  return (
    <Dialog open={trainer !== null} onOpenChange={(open) => { if (!deleting) onOpenChange(open) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Excluir professor da academia?</DialogTitle>
          <DialogDescription>
            {trainer?.name} perderá o acesso a esta academia. Convites pendentes serão revogados e vínculos ativos com alunos serão encerrados.
          </DialogDescription>
        </DialogHeader>
        <p className="px-5 py-2 text-sm text-on-surface-variant">
          A conta global e o histórico serão preservados. Esta ação não pode ser desfeita pela interface.
        </p>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" size="sm" disabled={deleting} />}>Cancelar</DialogClose>
          <Button type="button" variant="destructive" size="sm" disabled={deleting} onClick={onConfirm}>
            {deleting ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <Trash2 aria-hidden="true" />}
            {deleting ? "Excluindo..." : "Excluir professor"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
