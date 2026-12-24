import { AlertCircle, GraduationCap, ReceiptText, UserPlus, UserRoundX, Users } from "lucide-react"

import { TenantRole } from "@/lib/tenant-role"

import { formatOverviewMoney, getRoleOverview, type OverviewViewProps } from "../overview-data"
import { OverviewHeading, OverviewMetrics, OverviewPanel, OverviewPendingRow, OverviewQuickLink } from "../overview-ui"

export function ManagerOverview({ overview, periodLabel }: OverviewViewProps) {
  const data = getRoleOverview(overview.data, TenantRole.Manager)
  const loading = overview.isPending
  const error = overview.isError || (Boolean(overview.data) && !data)
  const retry = () => void overview.refetch()

  return (
    <div className="space-y-6">
      <OverviewHeading title="Visão Geral da Gerência" subtitle="Operação diária, acompanhamento financeiro e distribuição de alunos." periodLabel={periodLabel} />
      <OverviewMetrics items={[
        {
          label: "Alunos ativos", icon: Users, value: data?.activeStudents.toLocaleString("pt-BR"),
          loading, error, onRetry: retry,
        },
        {
          label: "Professores ativos", icon: GraduationCap, value: data?.activeTrainers.toLocaleString("pt-BR"),
          loading, error, onRetry: retry,
        },
        { label: "Recebido no período", icon: ReceiptText, value: formatOverviewMoney(data?.receivedAmount), note: "Pagamentos líquidos registrados", loading, error, onRetry: retry },
        { label: "Saldo em aberto", icon: AlertCircle, value: formatOverviewMoney(data?.outstandingBalance), note: "Faturas do período ainda em aberto", loading, error, onRetry: retry },
      ]} />
      <div className="grid gap-3 md:grid-cols-3">
        <OverviewQuickLink title="Cadastrar aluno" description="Iniciar uma nova matrícula" icon={UserPlus} href="/dashboard/students/new" />
        <OverviewQuickLink title="Ver alunos" description="Consultar cadastros e vínculos" icon={Users} href="/dashboard/students" />
        <OverviewQuickLink title="Ver financeiro" description="Consultar faturas e recebimentos" icon={ReceiptText} href="/dashboard/finance" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <OverviewPanel title="Alunos sem professor principal" icon={UserRoundX} href="/dashboard/students" linkLabel="Ver alunos">
          <OverviewPendingRow title="Sem professor principal" detail={data ? `${data.studentsWithoutPrimaryTrainer.toLocaleString("pt-BR")} alunos` : loading ? "Carregando" : "Dados indisponíveis"} />
        </OverviewPanel>
        <OverviewPanel title="Pendências financeiras" icon={AlertCircle} href="/dashboard/finance" linkLabel="Ver financeiro">
          <OverviewPendingRow title="Faturas vencidas" detail={data ? `${data.overdueInvoices.toLocaleString("pt-BR")} faturas` : loading ? "Carregando" : "Dados indisponíveis"} />
        </OverviewPanel>
      </div>
    </div>
  )
}
