import { CalendarDays, ClipboardList, Dumbbell, Users } from "lucide-react"

import { TenantRole } from "@/lib/tenant-role"

import { getRoleOverview, type OverviewViewProps } from "../overview-data"
import { OverviewEmpty, OverviewHeading, OverviewMetrics, OverviewPanel } from "../overview-ui"

export function InstructorOverview({ overview }: OverviewViewProps) {
  const data = getRoleOverview(overview.data, TenantRole.Instructor)
  const loading = overview.isPending
  const error = overview.isError || (Boolean(overview.data) && !data)

  return (
    <div className="space-y-6">
      <OverviewHeading title="Meus Alunos e Agenda" subtitle="Acompanhamento técnico, avaliações físicas e treinos sob sua responsabilidade." />
      <OverviewMetrics items={[
        { label: "Meus alunos", icon: Users, value: data?.myStudents.toLocaleString("pt-BR"), loading, error, onRetry: () => void overview.refetch() },
        { label: "Atendimentos do dia", icon: CalendarDays, value: data?.appointmentsToday?.toLocaleString("pt-BR"), loading, error, onRetry: () => void overview.refetch() },
        { label: "Avaliações pendentes", icon: ClipboardList, value: data?.pendingAssessments?.toLocaleString("pt-BR"), loading, error, onRetry: () => void overview.refetch() },
        { label: "Treinos para acompanhar", icon: Dumbbell, value: data?.workoutsToFollow?.toLocaleString("pt-BR"), loading, error, onRetry: () => void overview.refetch() },
      ]} />
      <div className="grid gap-4 lg:grid-cols-12">
        <OverviewPanel title="Seus alunos" icon={Users} className="lg:col-span-7">
          {data?.students.length ? (
            <ul className="divide-y divide-outline-variant/60 border-t border-outline-variant/60">
              {data.students.map((student) => <li key={student.tenantUserId} className="py-3 text-sm text-on-surface">{student.name}</li>)}
            </ul>
          ) : <OverviewEmpty />}
        </OverviewPanel>
        <OverviewPanel title="Sua agenda hoje" icon={CalendarDays} className="lg:col-span-5">
          <OverviewEmpty />
        </OverviewPanel>
      </div>
    </div>
  )
}
