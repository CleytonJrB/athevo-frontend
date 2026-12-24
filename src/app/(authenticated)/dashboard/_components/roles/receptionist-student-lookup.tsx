"use client"

import { useState, type FormEvent } from "react"
import { useQuery } from "@tanstack/react-query"
import { ReceiptText, Search, UserRoundCheck } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { listStudentInvoicesForStudent } from "@/services/student-finance-service"
import { listStudents } from "@/services/students-service"
import { StudentInvoiceStatus } from "@/types/student-finance"

import { OverviewEmpty, OverviewError } from "../overview-ui"

const money = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" })
const date = new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "UTC" })

export function ReceptionistStudentLookup({ tenantId }: { tenantId: string }) {
  const [draft, setDraft] = useState("")
  const [search, setSearch] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const students = useQuery({
    queryKey: ["overview", tenantId, "reception-students", search],
    queryFn: ({ signal }) => listStudents({ page: 1, pageSize: 5, search }, signal),
    enabled: Boolean(tenantId && search),
    staleTime: 30_000,
    meta: { skipGlobalErrorToast: true },
  })
  const invoices = useQuery({
    queryKey: ["overview", tenantId, "reception-invoices", selectedId],
    queryFn: ({ signal }) => {
      if (!selectedId) throw new Error("Selecione um aluno.")
      return listStudentInvoicesForStudent(selectedId, signal)
    },
    enabled: Boolean(tenantId && selectedId),
    staleTime: 30_000,
    meta: { skipGlobalErrorToast: true },
  })

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const nextSearch = draft.trim()
    if (!nextSearch) return
    setSelectedId(null)
    setSearch(nextSearch)
  }

  return (
    <div className="border-t border-outline-variant/60 pt-4">
      <form className="flex flex-col gap-2 sm:flex-row" onSubmit={submitSearch}>
        <label htmlFor="overview-reception-search" className="sr-only">Buscar aluno por nome ou e-mail</label>
        <Input
          id="overview-reception-search"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          maxLength={200}
          placeholder="Nome ou e-mail do aluno"
          className="h-10 min-w-0 flex-1 border-outline-variant bg-surface-container text-on-surface shadow-none placeholder:text-on-surface-variant/70"
        />
        <Button type="submit" disabled={!draft.trim()} className="h-10">
          <Search aria-hidden="true" /> Consultar
        </Button>
      </form>
      {!search ? (
        <p className="mt-4 border-t border-outline-variant/60 pt-3 text-sm text-on-surface-variant">
          Busque um aluno por nome ou e-mail.
        </p>
      ) : students.isPending ? (
        <div className="space-y-3 pt-4" aria-label="Buscando alunos">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : students.isError ? (
        <OverviewError onRetry={() => void students.refetch()} />
      ) : students.data?.items.length ? (
        <ul className="mt-4 divide-y divide-outline-variant/60 border-t border-outline-variant/60">
          {students.data.items.map((student) => (
            <li key={student.tenantUserId} className="py-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 space-y-1">
                  <p className="text-sm font-semibold text-on-surface">{student.name}</p>
                  <p className="break-all text-xs text-on-surface-variant">{student.email}</p>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                    <span className={student.active ? "font-medium text-green-400" : "text-on-surface-variant"}>
                      {student.active ? "Cadastro ativo" : "Cadastro inativo"}
                    </span>
                    {student.planName && (
                      <span className="text-on-surface-variant">Plano: <span className="text-on-surface">{student.planName}</span></span>
                    )}
                  </div>
                </div>
                <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                  <span title="Disponível em uma próxima etapa">
                    <Button type="button" variant="outline" size="sm" disabled className="w-full sm:w-auto">
                      <UserRoundCheck aria-hidden="true" /> Registrar check-in
                    </Button>
                  </span>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    aria-expanded={selectedId === student.tenantUserId}
                    onClick={() => setSelectedId(selectedId === student.tenantUserId ? null : student.tenantUserId)}
                  >
                    <ReceiptText aria-hidden="true" /> Ver faturas
                  </Button>
                </div>
              </div>
              {selectedId === student.tenantUserId && (
                <div className="mt-3 border-t border-outline-variant/60 pt-3">
                  {invoices.isPending ? (
                    <Skeleton className="h-12 w-full" aria-label="Carregando faturas" />
                  ) : invoices.isError ? (
                    <OverviewError onRetry={() => void invoices.refetch()} />
                  ) : invoices.data?.length ? (
                    <ul className="max-h-56 divide-y divide-outline-variant/40 overflow-y-auto">
                      {invoices.data.map((invoice) => (
                        <li key={invoice.id} className="flex flex-col gap-1 py-2 text-xs sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                          <span className="text-on-surface-variant">{invoice.planName} · Vence {date.format(new Date(invoice.dueDate))}</span>
                          <span className="font-medium tabular-nums text-on-surface">{money.format(invoice.netAmount)} · {invoice.status === StudentInvoiceStatus.Paid ? "Paga" : invoice.status === StudentInvoiceStatus.Cancelled ? "Cancelada" : invoice.status === StudentInvoiceStatus.PartiallyPaid ? "Parcialmente paga" : invoice.overdue ? "Vencida" : "Em aberto"}</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-on-surface-variant">Nenhuma fatura encontrada para este aluno.</p>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <OverviewEmpty message="Nenhum aluno encontrado." />
      )}
    </div>
  )
}
