"use client"

import { useRef, useState } from "react"
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { SearchX, UserRoundPlus } from "lucide-react"
import { useSession } from "next-auth/react"

import { Button } from "@/components/ui/button"
import { DataPagination } from "@/components/ui/data-pagination"
import { canManageTrainers } from "@/lib/tenant-role"
import { appToast } from "@/lib/toast"
import { deleteTrainer, listTrainers, resendInstructorInvitation, setTrainerStatus, uploadTrainerPhoto } from "@/services/trainers-service"
import type { Trainer, TrainerSummary } from "@/types/trainer"

import { TrainerCard, TrainerCardSkeleton } from "./trainer-card"
import { DeleteTrainerDialog } from "./delete-trainer-dialog"
import { TrainerDetailsSheet } from "./trainer-details-sheet"
import { TrainerFilters, type TrainerFilter } from "./trainer-filters"
import { TrainersPageHeader } from "./trainers-page-header"
import { TrainerStats } from "./trainer-stats"
import { TrainerStatusDialog } from "./trainer-status-dialog"

const pageSize = 6
const emptySummary: TrainerSummary = { active: 0, inactive: 0, pendingInvitation: 0, total: 0 }

export function TrainersDirectory() {
  const { data: session, status: sessionStatus } = useSession()
  const queryClient = useQueryClient()
  const photoInputRef = useRef<HTMLInputElement>(null)
  const photoTrainerRef = useRef<Trainer | null>(null)
  const [activeFilter, setActiveFilter] = useState<TrainerFilter>("all")
  const [page, setPage] = useState(1)
  const [details, setDetails] = useState<{ mode: "edit" | "view"; tenantUserId: string } | null>(null)
  const [statusTrainer, setStatusTrainer] = useState<Trainer | null>(null)
  const [trainerPendingDeletion, setTrainerPendingDeletion] = useState<Trainer | null>(null)
  const active = activeFilter === "all" ? undefined : activeFilter === "active"
  const canManage = canManageTrainers(session?.user.role)

  const trainersQuery = useQuery({
    queryKey: ["trainers", session?.user.tenantId, { active, page, pageSize }],
    queryFn: ({ signal }) => listTrainers({ active, page, pageSize }, signal),
    enabled: sessionStatus === "authenticated" && Boolean(session?.user.tenantId),
    placeholderData: keepPreviousData,
    meta: { errorTitle: "Não foi possível carregar os professores" },
  })

  async function refreshTrainers() {
    await queryClient.invalidateQueries({ queryKey: ["trainers", session?.user.tenantId] })
  }

  const resendMutation = useMutation({
    mutationFn: (trainer: Trainer) => resendInstructorInvitation(trainer.tenantUserId),
    onSuccess: async (_result, trainer) => {
      await refreshTrainers()
      appToast.success("Reenvio solicitado", `O novo convite para ${trainer.name} será enviado em breve.`)
    },
    onError: (error) => appToast.error(error, { title: "Erro ao reenviar convite" }),
  })

  const statusMutation = useMutation({
    mutationFn: (trainer: Trainer) => setTrainerStatus(trainer.tenantUserId, trainer.active ? "inactive" : "active"),
    onSuccess: async (_result, trainer) => {
      await refreshTrainers()
      setStatusTrainer(null)
      appToast.success(trainer.active ? "Professor desativado" : "Professor reativado")
    },
    onError: (error) => appToast.error(error, { title: "Erro ao alterar professor" }),
  })

  const photoMutation = useMutation({
    mutationFn: ({ file, trainer }: { file: File; trainer: Trainer }) => uploadTrainerPhoto(trainer.tenantUserId, file),
    onSuccess: async (_result, variables) => {
      await queryClient.invalidateQueries({
        queryKey: ["trainers", session?.user.tenantId, variables.trainer.tenantUserId, "photo"],
      })
      await refreshTrainers()
      appToast.success("Foto enviada", `A foto de ${variables.trainer.name} foi atualizada.`)
    },
    onError: (error) => appToast.error(error, { title: "Erro ao enviar foto" }),
  })

  const deleteMutation = useMutation({
    mutationFn: (trainer: Trainer) => deleteTrainer(trainer.tenantUserId),
    meta: {
      errorFallback: "Não foi possível excluir o professor. Tente novamente.",
      errorTitle: "Erro ao excluir professor",
    },
    onSuccess: async (_result, trainer) => {
      setTrainerPendingDeletion(null)
      if (details?.tenantUserId === trainer.tenantUserId) setDetails(null)
      if (statusTrainer?.tenantUserId === trainer.tenantUserId) setStatusTrainer(null)
      if (trainers.length === 1 && page > 1) setPage((current) => current - 1)
      appToast.success("Professor excluído", `${trainer.name} foi removido desta academia.`)
      await queryClient.invalidateQueries({ queryKey: ["trainers"] })
    },
  })

  function handleFilterChange(filter: TrainerFilter) {
    setActiveFilter(filter)
    setPage(1)
  }

  function choosePhoto(trainer: Trainer) {
    photoTrainerRef.current = trainer
    photoInputRef.current?.click()
  }

  function handlePhoto(file?: File) {
    const trainer = photoTrainerRef.current
    if (!file || !trainer) return
    if (!new Set(["image/jpeg", "image/png", "image/webp"]).has(file.type) || file.size < 1 || file.size > 5 * 1024 * 1024) {
      appToast.warning("Foto inválida", "Use uma imagem JPEG, PNG ou WebP de até 5 MB.")
      return
    }
    photoMutation.mutate({ file, trainer })
    if (photoInputRef.current) photoInputRef.current.value = ""
  }

  const trainers = trainersQuery.data?.items ?? []
  const summary = trainersQuery.data?.summary ?? emptySummary
  const total = trainersQuery.data?.totalCount ?? 0
  const isPending = sessionStatus === "loading" || trainersQuery.isPending
  const isFiltered = activeFilter !== "all"

  return (
    <div className="flex flex-col gap-8">
      <TrainersPageHeader
        canManage={canManage}
        onSchedule={() => appToast.info("A grade de horários estará disponível em breve.")}
        onExport={() => appToast.info("A exportação da equipe estará disponível em breve.")}
      />
      <TrainerStats summary={summary} loading={isPending} />
      <TrainerFilters activeFilter={activeFilter} summary={summary} loading={isPending} onFilterChange={handleFilterChange} />

      <section aria-label="Lista de professores" aria-busy={trainersQuery.isFetching}>
        {trainersQuery.isError ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 text-center">
            <p className="font-medium text-on-surface">Não foi possível carregar os professores</p>
            <p className="mt-1 text-sm text-on-surface-variant">Não foi possível carregar a equipe agora. Tente novamente em alguns instantes.</p>
            <Button type="button" variant="outline" className="mt-4" onClick={() => trainersQuery.refetch()}>Tentar novamente</Button>
          </div>
        ) : !isPending && total === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-xl border border-border bg-surface px-6 text-center">
            <span className="mb-5 flex size-14 items-center justify-center rounded-full border border-primary-container/20 bg-primary-container/10 text-primary-container">
              {isFiltered ? <SearchX aria-hidden="true" className="size-7" /> : <UserRoundPlus aria-hidden="true" className="size-7" />}
            </span>
            <p className="font-medium text-on-surface">{isFiltered ? "Nenhum professor encontrado" : "Nenhum professor cadastrado"}</p>
            <p className="mt-1 max-w-md text-sm text-on-surface-variant">{isFiltered ? "Não há professores com o status selecionado." : "Os professores vinculados a esta academia aparecerão aqui."}</p>
            {isFiltered && <Button type="button" variant="outline" className="mt-5" onClick={() => handleFilterChange("all")}>Limpar filtro</Button>}
          </div>
        ) : (
          <>
            <div id="trainers-grid" className="grid grid-cols-1 items-stretch gap-4 md:grid-cols-2 xl:grid-cols-3">
              {isPending
                ? Array.from({ length: pageSize }, (_, index) => <TrainerCardSkeleton key={index} />)
                : trainers.map((trainer) => (
                    <TrainerCard
                      key={trainer.id}
                      canManage={canManage}
                      trainer={trainer}
                      resendingInvitation={resendMutation.isPending && resendMutation.variables?.tenantUserId === trainer.tenantUserId}
                      onEdit={(item) => setDetails({ mode: "edit", tenantUserId: item.tenantUserId })}
                      onDelete={setTrainerPendingDeletion}
                      onResendInvitation={(item) => resendMutation.mutate(item)}
                      onToggleStatus={setStatusTrainer}
                      onUploadPhoto={choosePhoto}
                      onView={(item) => setDetails({ mode: "view", tenantUserId: item.tenantUserId })}
                    />
                  ))}
            </div>
            {!isPending && total > 0 && (
              <DataPagination page={page} pageSize={pageSize} total={total} anchorId="trainers-grid" itemLabel="professores" onPageChange={setPage} className="mt-6 rounded-xl border border-surface-container-high" />
            )}
          </>
        )}
      </section>

      <input ref={photoInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => handlePhoto(event.target.files?.[0])} />
      <TrainerDetailsSheet
        mode={details?.mode ?? "view"}
        open={details !== null}
        tenantUserId={details?.tenantUserId ?? null}
        onOpenChange={(open) => { if (!open) setDetails(null) }}
        onSaved={refreshTrainers}
      />
      <TrainerStatusDialog
        trainer={statusTrainer}
        changing={statusMutation.isPending}
        onOpenChange={(open) => { if (!open) setStatusTrainer(null) }}
        onConfirm={() => { if (statusTrainer) statusMutation.mutate(statusTrainer) }}
      />
      <DeleteTrainerDialog
        trainer={trainerPendingDeletion}
        deleting={deleteMutation.isPending}
        onOpenChange={(open) => { if (!open) setTrainerPendingDeletion(null) }}
        onConfirm={() => { if (trainerPendingDeletion) deleteMutation.mutate(trainerPendingDeletion) }}
      />
    </div>
  )
}
