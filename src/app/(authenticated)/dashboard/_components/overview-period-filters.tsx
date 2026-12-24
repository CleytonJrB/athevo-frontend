"use client"

import { useState } from "react"
import { CalendarDays, Check, ChevronDown, SlidersHorizontal } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DateRangeDialog } from "@/components/ui/date-range-dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import type { OverviewFilter, OverviewPeriod, OverviewPeriodCode } from "@/types/overview"

const periodOptions: { code: OverviewPeriodCode; label: string }[] = [
  { code: "today", label: "Hoje" },
  { code: "currentWeek", label: "Semana atual" },
  { code: "previousWeek", label: "Semana passada" },
  { code: "custom", label: "Customizado" },
]

function periodLabel(code: OverviewPeriodCode) {
  return periodOptions.find((option) => option.code === code)?.label ?? "Semana atual"
}

function shortDate(value: string) {
  const [year, month, day] = value.split("-")
  return year && month && day ? `${day}/${month}` : value
}

export function formatOverviewPeriod(filter: OverviewFilter, period?: OverviewPeriod) {
  const label = periodLabel(filter.period)
  if (!period || period.code !== filter.period) return label
  return `${label} (${shortDate(period.startDate)} - ${shortDate(period.endDate)})`
}

export function OverviewPeriodFilters({
  value,
  onChange,
}: {
  value: OverviewFilter
  onChange: (filter: OverviewFilter) => void
}) {
  const [showCustom, setShowCustom] = useState(false)

  function selectPeriod(code: OverviewPeriodCode) {
    if (code === "custom") {
      setShowCustom(true)
      return
    }
    setShowCustom(false)
    onChange({ period: code })
  }

  function applyCustom(startDate: string, endDate: string) {
    setShowCustom(false)
    onChange({ period: "custom", startDate, endDate })
  }

  return (
    <section aria-label="Filtros da visão geral" className="rounded-md border border-outline-variant bg-surface-container-low px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-medium text-on-surface-variant">
          <SlidersHorizontal aria-hidden="true" className="size-4 text-primary-container" />
          Filtros
        </span>
        <div className="flex items-center gap-2">
          <span className="text-xs text-on-surface-variant">Período:</span>
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button type="button" variant="outline" size="sm" className="border-outline-variant bg-surface-container text-on-surface hover:border-primary-container hover:bg-surface-container-high" />}>
              <CalendarDays aria-hidden="true" className="size-4 text-primary-container" />
              {periodLabel(value.period)}
              <ChevronDown aria-hidden="true" className="size-4 text-on-surface-variant" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-44">
              {periodOptions.map(({ code, label }) => (
                <DropdownMenuItem key={code} onClick={() => selectPeriod(code)}>
                  {label}
                  {value.period === code ? <Check aria-hidden="true" className="ml-auto size-4" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      {showCustom && <DateRangeDialog startDate={value.period === "custom" ? value.startDate : undefined} endDate={value.period === "custom" ? value.endDate : undefined} onClose={() => setShowCustom(false)} onApply={applyCustom} />}
    </section>
  )
}
