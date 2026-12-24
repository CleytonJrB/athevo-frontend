import type { UseQueryResult } from "@tanstack/react-query"

import type { TenantRole } from "@/lib/tenant-role"
import type { OverviewDataForRole, OverviewResponse } from "@/types/overview"

export interface OverviewViewProps {
  overview: UseQueryResult<OverviewResponse, Error>
  periodLabel: string
}

export function getRoleOverview<R extends TenantRole>(
  response: OverviewResponse | undefined,
  role: R,
): OverviewDataForRole<R> | undefined {
  return response?.role === role ? response.data as OverviewDataForRole<R> : undefined
}

const currencyFormatter = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })

export function formatOverviewMoney(value: number | null | undefined) {
  return value == null ? undefined : currencyFormatter.format(value)
}
