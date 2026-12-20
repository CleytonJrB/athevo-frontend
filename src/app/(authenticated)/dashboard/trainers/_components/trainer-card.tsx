import { ArrowRight, Camera, Edit3, Loader2, Mail, MailPlus, MoreVertical, Trash2, UserRoundCheck, UserRoundX } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Skeleton } from "@/components/ui/skeleton"
import { formatTrainerSpecialties } from "@/lib/trainer-options"
import { cn } from "@/lib/utils"
import type { Trainer } from "@/types/trainer"

import { TrainerAvatar } from "./trainer-avatar"

interface TrainerCardProps {
  canManage: boolean
  trainer: Trainer
  resendingInvitation: boolean
  onEdit: (trainer: Trainer) => void
  onDelete: (trainer: Trainer) => void
  onResendInvitation: (trainer: Trainer) => void
  onToggleStatus: (trainer: Trainer) => void
  onUploadPhoto: (trainer: Trainer) => void
  onView: (trainer: Trainer) => void
}

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
})

export function TrainerCard({
  canManage,
  trainer,
  resendingInvitation,
  onEdit,
  onDelete,
  onResendInvitation,
  onToggleStatus,
  onUploadPhoto,
  onView,
}: TrainerCardProps) {
  const pendingInvitation = trainer.status === "pendingInvitation"
  const specialties = formatTrainerSpecialties(trainer.specialty)

  return (
    <article className="group flex h-full flex-col justify-between rounded-xl border border-surface-container-high bg-surface p-4 transition-colors hover:border-outline-variant">
      <div className="mb-3">
        <div className="mb-3 flex min-h-10 items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <TrainerAvatar
              className="size-10 border-2 border-primary-container/40 p-0.5"
              hasPhoto={trainer.hasPhoto}
              name={trainer.name}
              tenantUserId={trainer.tenantUserId}
            />
            <div className="min-w-0">
              <h2 className="truncate text-[15px] leading-tight font-semibold text-on-surface">
                {trainer.name}
              </h2>
              <span
                className="mt-0.5 inline-block max-w-full truncate rounded border border-primary-container/20 bg-primary-container/10 px-2 py-0.5 text-xs text-primary-container"
                title={specialties}
              >
                {specialties}
              </span>
            </div>
          </div>

          {canManage && <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-busy={resendingInvitation}
                  aria-label={`Mais opções para ${trainer.name}`}
                  className="text-on-surface-variant hover:bg-surface-container hover:text-on-surface"
                />
              }
            >
              {resendingInvitation ? <Loader2 aria-hidden="true" className="animate-spin" /> : <MoreVertical aria-hidden="true" />}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem onClick={() => onEdit(trainer)}>
                <Edit3 aria-hidden="true" />
                Editar professor
              </DropdownMenuItem>
              {trainer.canResendInvitation && (
                <DropdownMenuItem disabled={resendingInvitation} onClick={() => onResendInvitation(trainer)}>
                  {resendingInvitation ? <Loader2 aria-hidden="true" className="animate-spin" /> : <MailPlus aria-hidden="true" />}
                  {resendingInvitation ? "Reenviando convite..." : "Reenviar convite"}
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onUploadPhoto(trainer)}>
                <Camera aria-hidden="true" />
                {trainer.hasPhoto ? "Alterar foto" : "Enviar foto"}
              </DropdownMenuItem>
              {!pendingInvitation && (
                <DropdownMenuItem
                  className={!trainer.active ? "text-success focus:text-success" : "text-error focus:text-error"}
                  onClick={() => onToggleStatus(trainer)}
                >
                  {trainer.active ? <UserRoundX aria-hidden="true" /> : <UserRoundCheck aria-hidden="true" />}
                  {trainer.active ? "Desativar professor" : "Reativar professor"}
                </DropdownMenuItem>
              )}
              <DropdownMenuSeparator className="my-1.5" />
              <DropdownMenuItem
                variant="destructive"
                className="gap-2 py-1.5 hover:bg-destructive/15 focus:bg-destructive/20 dark:hover:bg-destructive/25"
                onClick={() => onDelete(trainer)}
              >
                <Trash2 aria-hidden="true" />
                Excluir professor
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          }
        </div>

        <div className="mb-3 flex min-w-0 items-center gap-2 border-b border-surface-container-high pb-3 text-xs text-on-surface-variant">
          <Mail aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate" title={trainer.email}>
            {trainer.email}
          </span>
        </div>

        <div className="grid auto-rows-fr grid-cols-2 gap-2.5">
          <div className="flex min-w-0 flex-col justify-between rounded-lg border border-surface-container bg-surface-container-low p-2.5">
            <p className="mb-1 text-xs text-on-surface-variant">Cadastro</p>
            <p className="truncate text-sm font-semibold text-on-surface">
              {dateFormatter.format(new Date(trainer.createdAt))}
            </p>
          </div>
          <div className="flex min-w-0 flex-col justify-between rounded-lg border border-surface-container bg-surface-container-low p-2.5">
            <p className="mb-1 text-xs text-on-surface-variant">Registro profissional</p>
            <p className="truncate text-sm font-semibold text-on-surface">
              {trainer.registrationNumber ?? "—"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-surface-container-high pt-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span
            aria-hidden="true"
            className={cn(
              "size-2 shrink-0 rounded-full",
              pendingInvitation
                ? "bg-primary-container"
                : trainer.active
                ? "bg-success shadow-[0_0_8px_rgba(34,197,94,0.6)]"
                : "bg-on-surface-variant",
            )}
          />
          <span className="truncate text-xs font-medium text-on-surface">
            {pendingInvitation
              ? "Convite pendente"
              : trainer.active ? "Cadastro ativo" : "Cadastro inativo"}
          </span>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={() => onView(trainer)}
          className="h-7 shrink-0 gap-1 px-1 text-xs font-semibold text-primary-container hover:bg-primary-container/10 hover:text-primary-container"
        >
          Ver perfil
          <ArrowRight aria-hidden="true" />
        </Button>
      </div>
    </article>
  )
}

export function TrainerCardSkeleton() {
  return (
    <div className="flex h-58 flex-col rounded-xl border border-surface-container-high bg-surface p-4">
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-5 w-44" />
        </div>
      </div>
      <Skeleton className="mt-4 h-4 w-4/5" />
      <div className="mt-4 grid grid-cols-2 gap-2.5">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
      <Skeleton className="mt-auto h-7 w-full" />
    </div>
  )
}
