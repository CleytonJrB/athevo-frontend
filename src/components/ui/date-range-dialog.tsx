"use client"

import { useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

interface DateRangeDialogProps {
  startDate?: string
  endDate?: string
  onApply: (startDate: string, endDate: string) => void
  onClose: () => void
}

const weekdays = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" })
const dateFormatter = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })
const fullDateFormatter = new Intl.DateTimeFormat("pt-BR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

function isoDate(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(date.getUTCDate()).padStart(2, "0")}`
}

function localToday() {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`
}

function parseDate(value: string) {
  return new Date(`${value}T00:00:00Z`)
}

function rangeLength(startDate: string, endDate: string) {
  return Math.round((parseDate(endDate).getTime() - parseDate(startDate).getTime()) / 86_400_000) + 1
}

function calendarDays(month: Date) {
  const first = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), 1))
  const leadingDays = (first.getUTCDay() + 6) % 7
  return Array.from({ length: 42 }, (_, index) =>
    new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth(), index - leadingDays + 1)),
  )
}

export function DateRangeDialog({ startDate: initialStart, endDate: initialEnd, onApply, onClose }: DateRangeDialogProps) {
  const [startDate, setStartDate] = useState(initialStart ?? "")
  const [endDate, setEndDate] = useState(initialEnd ?? "")
  const [visibleMonth, setVisibleMonth] = useState(() => {
    const initial = initialStart ? parseDate(initialStart) : new Date()
    return new Date(Date.UTC(initial.getUTCFullYear(), initial.getUTCMonth(), 1))
  })

  const tooLong = Boolean(startDate && endDate && rangeLength(startDate, endDate) > 366)
  const canApply = Boolean(startDate && endDate && !tooLong)
  const today = localToday()

  function selectDay(day: Date) {
    const selected = isoDate(day)
    if (!startDate || endDate || selected < startDate) {
      setStartDate(selected)
      setEndDate("")
    } else {
      setEndDate(selected)
    }
    if (day.getUTCMonth() !== visibleMonth.getUTCMonth() || day.getUTCFullYear() !== visibleMonth.getUTCFullYear()) {
      setVisibleMonth(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1)))
    }
  }

  function moveMonth(offset: number) {
    setVisibleMonth((current) => new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + offset, 1)))
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose() }}>
      <DialogContent className="max-w-md rounded-md border-outline-variant bg-surface-container-low text-on-surface">
        <DialogHeader className="border-outline-variant">
          <DialogTitle className="flex items-center gap-2">
            <CalendarDays aria-hidden="true" className="size-5 text-primary-container" />
            Período customizado
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 px-5 py-4">
          <div className="grid grid-cols-2 gap-3">
            <div className={`min-w-0 rounded-md border px-3 py-2 ${startDate && !endDate ? "border-primary-container" : "border-outline-variant"}`}>
              <span className="block text-xs text-on-surface-variant">De</span>
              <span className="block truncate text-sm font-medium">{startDate ? dateFormatter.format(parseDate(startDate)) : "Selecione a data"}</span>
            </div>
            <div className={`min-w-0 rounded-md border px-3 py-2 ${startDate && !endDate ? "border-primary-container" : "border-outline-variant"}`}>
              <span className="block text-xs text-on-surface-variant">Até</span>
              <span className="block truncate text-sm font-medium">{endDate ? dateFormatter.format(parseDate(endDate)) : "Selecione a data"}</span>
            </div>
          </div>

          <div className="rounded-md border border-outline-variant bg-surface-container p-3">
            <div className="mb-3 flex items-center justify-between gap-2">
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Mês anterior" onClick={() => moveMonth(-1)}>
                <ChevronLeft aria-hidden="true" />
              </Button>
              <span className="text-sm font-semibold capitalize">{monthFormatter.format(visibleMonth)}</span>
              <Button type="button" variant="ghost" size="icon-sm" aria-label="Próximo mês" onClick={() => moveMonth(1)}>
                <ChevronRight aria-hidden="true" />
              </Button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {weekdays.map((day) => <span key={day} className="py-1 text-[11px] font-medium text-on-surface-variant">{day}</span>)}
              {calendarDays(visibleMonth).map((day) => {
                const value = isoDate(day)
                const endpoint = value === startDate || value === endDate
                const insideRange = Boolean(startDate && endDate && value > startDate && value < endDate)
                const outsideMonth = day.getUTCMonth() !== visibleMonth.getUTCMonth()
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={fullDateFormatter.format(day)}
                    aria-pressed={endpoint}
                    onClick={() => selectDay(day)}
                    className={`flex aspect-square w-full items-center justify-center rounded-md text-sm tabular-nums outline-none transition-colors focus-visible:ring-2 focus-visible:ring-primary-container ${endpoint ? "bg-primary text-primary-foreground font-semibold" : insideRange ? "bg-primary-container/20 text-on-surface" : "hover:bg-surface-container-high"} ${outsideMonth && !endpoint && !insideRange ? "text-on-surface-variant/60" : ""}`}
                  >
                    {day.getUTCDate()}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => { setStartDate(today); setEndDate(today); setVisibleMonth(new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, 1))) }}>Hoje</Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setStartDate(""); setEndDate("") }}>Limpar</Button>
          </div>
          {tooLong && <p role="alert" className="text-xs text-red-400">O período pode ter no máximo 366 dias.</p>}
        </div>

        <DialogFooter className="border-outline-variant">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="button" disabled={!canApply} onClick={() => onApply(startDate, endDate)}>Aplicar período</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
