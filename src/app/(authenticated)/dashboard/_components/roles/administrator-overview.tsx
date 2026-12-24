import { CalendarDays, ClipboardList, GraduationCap, ReceiptText, Users } from "lucide-react"

import { TenantRole } from "@/lib/tenant-role"

import { formatOverviewMoney, getRoleOverview, type OverviewViewProps } from "../overview-data"
import { OverviewEmpty, OverviewHeading, OverviewMetrics, OverviewPanel, OverviewPendingRow, OverviewQuickLink } from "../overview-ui"

export function AdministratorOverview({ overview, periodLabel }: OverviewViewProps) {
  const data = getRoleOverview(overview.data, TenantRole.Administrator)
  const loading = overview.isPending
  const error = overview.isError || (Boolean(overview.data) && !data)
  const retry = () => void overview.refetch()

  return (
    <div className="space-y-6">
      <OverviewHeading title="Visão Geral Administrativa" subtitle="Controle operacional, cadastros, convites e acompanhamento financeiro." periodLabel={periodLabel} />
      <OverviewMetrics items={[
        {
          label: "Alunos ativos", icon: Users, value: data?.activeStudents.toLocaleString("pt-BR"),
          loading, error, onRetry: retry,
        },
        { label: "Recebido no período", icon: ReceiptText, value: formatOverviewMoney(data?.revenue), note: "Pagamentos líquidos registrados", loading, error, onRetry: retry },
        {
          label: "Convites pendentes", icon: ClipboardList,
          value: data?.pendingInvitations.toLocaleString("pt-BR"),
          note: "Professores aguardando aceite",
          loading, error, onRetry: retry,
        },
        { label: "Pendências de cadastro", icon: GraduationCap, value: data?.incompleteRegistrations?.toLocaleString("pt-BR"), loading, error, onRetry: retry },
      ]} />
      <div className="grid gap-3 md:grid-cols-3">
        <OverviewQuickLink title="Gestão de Alunos" description="Matrículas, planos e fichas" icon={Users} href="/dashboard/students" />
        <OverviewQuickLink title="Gestão de Professores" description="Equipe e vínculos" icon={GraduationCap} href="/dashboard/trainers" />
        <OverviewQuickLink title="Gestão Financeira" description="Faturas e recebimentos" icon={ReceiptText} href="/dashboard/finance" />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <OverviewPanel title="Convites e cadastros pendentes" icon={ClipboardList} href="/dashboard/trainers" linkLabel="Ver professores">
          <OverviewPendingRow
            title="Convites de professores pendentes"
            detail={loading ? "Carregando" : error ? "Dados indisponíveis" : `${data?.pendingInvitations ?? 0} aguardando aceite`}
          />
          <OverviewPendingRow title="Cadastros incompletos" detail="Sem informações para exibir" />
        </OverviewPanel>
        <OverviewPanel title="Agenda do dia" icon={CalendarDays}>
          <OverviewEmpty />
        </OverviewPanel>
      </div>
    </div>
  )
}
