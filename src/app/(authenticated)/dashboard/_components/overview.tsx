"use client"

import { useState, type ReactNode } from "react"
import { useQuery } from "@tanstack/react-query"
import { useSession } from "next-auth/react"

import { TenantRole } from "@/lib/tenant-role"
import { Skeleton } from "@/components/ui/skeleton"
import { getOverview } from "@/services/overview-service"
import type { OverviewFilter } from "@/types/overview"

import { formatOverviewPeriod, OverviewPeriodFilters } from "./overview-period-filters"
import { AdministratorOverview } from "./roles/administrator-overview"
import { InstructorOverview } from "./roles/instructor-overview"
import { ManagerOverview } from "./roles/manager-overview"
import { OwnerOverview } from "./roles/owner-overview"
import { ReceptionistOverview } from "./roles/receptionist-overview"
import { StudentOverview } from "./roles/student-overview"

const defaultFilter: OverviewFilter = { period: "currentWeek" }

export default function Overview() {
  const { data: session, status } = useSession()
  const [filter, setFilter] = useState<OverviewFilter>(defaultFilter)
  const role = session?.user.role
  const hasPeriodFilter = role !== TenantRole.Instructor && role !== TenantRole.Student
  const activeFilter = hasPeriodFilter ? filter : defaultFilter
  const tenantId = session?.user.tenantId
  const userId = session?.user.id
  const overview = useQuery({
    queryKey: ["overview", tenantId, userId, role, activeFilter.period, activeFilter.startDate, activeFilter.endDate],
    queryFn: ({ signal }) => getOverview(activeFilter, signal),
    enabled: status === "authenticated" && Boolean(tenantId && userId && role),
    staleTime: 60_000,
    meta: { skipGlobalErrorToast: true },
  })

  if (status === "loading") {
    return (
      <div className="space-y-6" aria-label="Carregando visão geral">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-32 rounded-md" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-md" />
      </div>
    )
  }

  if (!tenantId) {
    return (
      <div className="rounded-md border border-outline-variant bg-surface-container-low p-6">
        <h1 className="text-xl font-semibold text-on-surface">Acesso restrito</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Não foi possível identificar sua academia.
        </p>
      </div>
    )
  }

  const periodLabel = formatOverviewPeriod(activeFilter, overview.data?.period)
  let content: ReactNode

  switch (role) {
    case TenantRole.Owner:
      content = <OwnerOverview overview={overview} periodLabel={periodLabel} />
      break
    case TenantRole.Administrator:
      content = <AdministratorOverview overview={overview} periodLabel={periodLabel} />
      break
    case TenantRole.Manager:
      content = <ManagerOverview overview={overview} periodLabel={periodLabel} />
      break
    case TenantRole.Instructor:
      content = <InstructorOverview overview={overview} periodLabel={periodLabel} />
      break
    case TenantRole.Receptionist:
      content = <ReceptionistOverview tenantId={tenantId} overview={overview} periodLabel={periodLabel} />
      break
    case TenantRole.Student:
      content = <StudentOverview overview={overview} periodLabel={periodLabel} />
      break
    default:
      return (
        <div className="rounded-md border border-outline-variant bg-surface-container-low p-6">
          <h1 className="text-xl font-semibold text-on-surface">Acesso restrito</h1>
          <p className="mt-2 text-sm text-on-surface-variant">
            Não foi possível identificar seu acesso nesta academia.
          </p>
        </div>
      )
  }

  return (
    <div className="space-y-6">
      {hasPeriodFilter && <OverviewPeriodFilters value={filter} onChange={setFilter} />}
      {content}
    </div>
  )
}
