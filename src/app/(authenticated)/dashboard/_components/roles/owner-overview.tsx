import { AlertCircle, CalendarDays, ReceiptText, UserPlus, Users } from "lucide-react"

import { TenantRole } from "@/lib/tenant-role"

import { formatOverviewMoney, getRoleOverview, type OverviewViewProps } from "../overview-data"
import { OverviewEmpty, OverviewHeading, OverviewMetrics, OverviewPanel, OverviewPendingRow } from "../overview-ui"

export function OwnerOverview({ overview, periodLabel }: OverviewViewProps) {
  const data = getRoleOverview(overview.data, TenantRole.Owner)
  const loading = overview.isPending
  const error = overview.isError || (Boolean(overview.data) && !data)
  const retry = () => void overview.refetch()
  const count = (value?: number) => value?.toLocaleString("pt-BR")
  const overviewItems = [
    {
      label: "Alunos ativos",
      icon: Users,
      value: count(data?.activeStudents),
      valueClassName: "text-on-surface",
      loading, error, onRetry: retry,
    },
    {
      label: "Novos alunos",
      icon: UserPlus,
      value: count(data?.newStudents),
      note: "Cadastros ativos no período",
      valueClassName: "text-on-surface",
      loading, error, onRetry: retry,
    },
    {
      label: "Valor recebido",
      icon: ReceiptText,
      value: formatOverviewMoney(data?.receivedAmount),
      note: "Pagamentos líquidos no período",
      valueClassName: "text-success",
      loading, error, onRetry: retry
    },
    {
      label: "Saldo em aberto",
      icon: AlertCircle,
      value: formatOverviewMoney(data?.outstandingBalance),
      note: "Faturas do período ainda em aberto",
      valueClassName: "text-primary-container",
      loading, error, onRetry: retry
    },
  ]

  return (
    <div className="space-y-6">
      <OverviewHeading title="Visão Geral da Academia" subtitle="Resumo executivo de alunos, receitas e pendências operacionais." periodLabel={periodLabel} />
      <OverviewMetrics items={overviewItems} />
      <div className="grid gap-4 lg:grid-cols-12">
        <OverviewPanel title="Pendências que exigem ação" icon={AlertCircle} className="lg:col-span-7">
          <OverviewPendingRow title="Faturas vencidas" detail={data ? `${count(data.overdueInvoices)} faturas` : "Dados indisponíveis"} href="/dashboard/finance" action="Ver faturas" />
          <OverviewPendingRow title="Alunos sem professor principal" detail={data ? `${count(data.studentsWithoutPrimaryTrainer)} alunos` : "Dados indisponíveis"} href="/dashboard/students" action="Ver alunos" />
          <OverviewPendingRow
            title="Convites de professores pendentes"
            detail={loading ? "Carregando" : error ? "Dados indisponíveis" : `${count(data?.pendingInstructorInvitations)} aguardando aceite`}
            href="/dashboard/trainers"
            action="Ver professores"
          />
        </OverviewPanel>
        <OverviewPanel title="Agenda do dia" icon={CalendarDays} className="lg:col-span-5">
          <OverviewEmpty />
        </OverviewPanel>
      </div>
      <OverviewPanel title="Movimentação recente" icon={ReceiptText} href="/dashboard/finance" linkLabel="Ver financeiro">
        <OverviewEmpty />
      </OverviewPanel>
    </div>
  )
}
