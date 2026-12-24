import { CalendarDays, ClipboardList, Dumbbell, ReceiptText, UserRoundCheck } from "lucide-react"

import { Skeleton } from "@/components/ui/skeleton"
import { TenantRole } from "@/lib/tenant-role"
import { StudentInvoiceStatus } from "@/types/student-finance"

import { getRoleOverview, type OverviewViewProps } from "../overview-data"
import { OverviewEmpty, OverviewError, OverviewHeading, OverviewMetrics, OverviewPanel } from "../overview-ui"

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })

export function StudentOverview({ overview }: OverviewViewProps) {
  const data = getRoleOverview(overview.data, TenantRole.Student)
  const error = overview.isError || (Boolean(overview.data) && !data)
  const latestInvoice = data?.latestInvoice

  return (
    <div className="space-y-6">
      <OverviewHeading title="Meu Painel" subtitle="Acompanhe seu próximo treino, matrícula, faturas e histórico de check-ins." />
      <OverviewMetrics items={[
        { label: "Próximo treino", icon: Dumbbell },
        { label: "Matrícula atual", icon: ClipboardList, value: data?.currentEnrollment?.planName, loading: overview.isPending, error, onRetry: () => void overview.refetch() },
        {
          label: "Fatura mais recente", icon: ReceiptText,
          value: latestInvoice ? money.format(latestInvoice.netAmount) : undefined,
          note: latestInvoice ? `Vencimento: ${date.format(new Date(latestInvoice.dueDate))}` : undefined,
          loading: overview.isPending, error, onRetry: () => void overview.refetch(),
        },
        { label: "Check-ins recentes", icon: UserRoundCheck, value: data?.recentCheckIns?.toLocaleString("pt-BR"), loading: overview.isPending, error, onRetry: () => void overview.refetch() },
      ]} />
      <div className="grid gap-4 lg:grid-cols-2">
        <OverviewPanel title="Suas faturas" icon={ReceiptText} href="/dashboard/my-finance" linkLabel="Ver meu financeiro">
          {overview.isPending ? (
            <div className="space-y-3" aria-label="Carregando faturas">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : error ? (
            <OverviewError onRetry={() => void overview.refetch()} />
          ) : data?.invoices.length ? (
            <ul className="divide-y divide-outline-variant/60 border-t border-outline-variant/60">
              {data.invoices.map((invoice) => (
                <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-on-surface">{invoice.planName}</p>
                    <p className="text-xs text-on-surface-variant">Vence {date.format(new Date(invoice.dueDate))}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium tabular-nums text-on-surface">{money.format(invoice.netAmount)}</p>
                    <p className="text-xs text-on-surface-variant">
                      {invoice.status === StudentInvoiceStatus.Paid ? "Paga" :
                        invoice.status === StudentInvoiceStatus.Cancelled ? "Cancelada" :
                          invoice.status === StudentInvoiceStatus.PartiallyPaid ? "Parcialmente paga" :
                          "Em aberto"}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <OverviewEmpty message="Nenhuma fatura encontrada." />
          )}
        </OverviewPanel>
        <OverviewPanel title="Seus check-ins recentes" icon={UserRoundCheck}>
          <OverviewEmpty />
        </OverviewPanel>
      </div>
      <OverviewPanel title="Próximos compromissos" icon={CalendarDays}>
        <OverviewEmpty />
      </OverviewPanel>
    </div>
  )
}
