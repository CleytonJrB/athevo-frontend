import { Loader2, UserRoundCheck, UserRoundX } from "lucide-react"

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

interface TrainerStatusDialogProps {
  changing: boolean
  onConfirm: () => void
  onOpenChange: (open: boolean) => void
  trainer: Trainer | null
}

export function TrainerStatusDialog({ changing, onConfirm, onOpenChange, trainer }: TrainerStatusDialogProps) {
  const activating = trainer ? !trainer.active : false
  return (
    <Dialog open={trainer !== null} onOpenChange={(open) => { if (!changing) onOpenChange(open) }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{activating ? "Reativar professor?" : "Desativar professor?"}</DialogTitle>
          <DialogDescription>
            {activating
              ? `${trainer?.name} voltará a ficar disponível na academia.`
              : `${trainer?.name} perderá o acesso e os vínculos atuais com alunos serão encerrados.`}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose render={<Button type="button" variant="outline" size="sm" disabled={changing} />}>Cancelar</DialogClose>
          <Button type="button" size="sm" variant={activating ? "default" : "destructive"} disabled={changing} onClick={onConfirm}>
            {changing ? <Loader2 aria-hidden="true" className="animate-spin" /> : activating ? <UserRoundCheck aria-hidden="true" /> : <UserRoundX aria-hidden="true" />}
            {activating ? "Reativar" : "Desativar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
