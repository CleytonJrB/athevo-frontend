import { CalendarDays, ClipboardList, Search, UserPlus, UserRoundCheck } from "lucide-react"

import { TenantRole } from "@/lib/tenant-role"

import { getRoleOverview, type OverviewViewProps } from "../overview-data"
import { OverviewEmpty, OverviewHeading, OverviewMetrics, OverviewPanel } from "../overview-ui"
import { ReceptionistStudentLookup } from "./receptionist-student-lookup"

export function ReceptionistOverview({ tenantId, overview, periodLabel }: OverviewViewProps & { tenantId: string }) {
  const data = getRoleOverview(overview.data, TenantRole.Receptionist)
  const loading = overview.isPending
  const error = overview.isError || (Boolean(overview.data) && !data)
  const retry = () => void overview.refetch()

  return (
    <div className="space-y-6">
      <OverviewHeading title="Recepção e Atendimento" subtitle="Controle de acesso, check-ins, agendamentos e consulta individual de alunos." periodLabel={periodLabel} />
      <OverviewMetrics items={[
        { label: "Check-ins do dia", icon: UserRoundCheck, value: data?.checkInsToday?.toLocaleString("pt-BR"), loading, error, onRetry: retry },
        { label: "Agenda de hoje", icon: CalendarDays, value: data?.appointmentsToday?.toLocaleString("pt-BR"), loading, error, onRetry: retry },
        { label: "Cadastros recentes", icon: UserPlus, value: data?.recentRegistrations.toLocaleString("pt-BR"), loading, error, onRetry: retry },
        { label: "Convites pendentes", icon: ClipboardList, value: data?.pendingInvitations.toLocaleString("pt-BR"), loading, error, onRetry: retry },
      ]} />
      <OverviewPanel title="Consulta rápida de aluno" icon={Search} href="/dashboard/students" linkLabel="Ver todos os alunos">
        <ReceptionistStudentLookup tenantId={tenantId} />
      </OverviewPanel>
      <div className="grid gap-4 lg:grid-cols-2">
        <OverviewPanel title="Check-ins recentes" icon={UserRoundCheck}>
          <OverviewEmpty />
        </OverviewPanel>
        <OverviewPanel title="Agenda de hoje" icon={CalendarDays}>
          <OverviewEmpty />
        </OverviewPanel>
      </div>
    </div>
  )
}
