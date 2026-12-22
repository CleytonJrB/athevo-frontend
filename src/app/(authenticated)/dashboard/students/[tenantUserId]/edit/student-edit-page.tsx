"use client"

import { useQuery } from "@tanstack/react-query"
import { useSession } from "next-auth/react"
import Link from "next/link"
import { AlertCircle, ArrowLeft, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { canEditStudentProfile } from "@/lib/tenant-role"
import { getStudentEdit } from "@/services/students-service"
import { StudentEditForm } from "./student-edit-form"

export function StudentEditPage({ tenantUserId }: { tenantUserId: string }) {
  const { data: session, status } = useSession()
  const tenantId = session?.user.tenantId
  const allowed = canEditStudentProfile(session?.user.role)
  const query = useQuery({
    queryKey: ["students", tenantId, tenantUserId, "edit"],
    queryFn: ({ signal }) => getStudentEdit(tenantUserId, signal),
    enabled: status === "authenticated" && Boolean(tenantId) && allowed,
    meta: { skipGlobalErrorToast: true },
    retry: false,
  })

  if (status === "loading" || (allowed && query.isPending && query.isFetching)) {
    return <StudentEditLoading />
  }
  if (!allowed || !tenantId) {
    return <div className="space-y-4"><h1 className="text-xl font-semibold">Acesso indisponível</h1><p className="text-sm text-on-surface-variant">Seu perfil não pode editar este cadastro.</p><Button variant="outline" href="/dashboard/students">Voltar para alunos</Button></div>
  }
  if (!query.data) {
    return (
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <PageHeading />
        <div role="alert" className="flex min-h-72 flex-col items-center justify-center gap-4 border-y border-destructive/30 px-5 py-12 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-destructive/10 text-destructive"><AlertCircle className="size-6" /></span>
          <div className="space-y-1"><h2 className="text-lg font-semibold">Não foi possível carregar os dados do aluno</h2><p className="max-w-md text-sm text-on-surface-variant">Verifique o acesso à academia e tente novamente.</p></div>
          <Button onClick={() => void query.refetch()}><RefreshCw /> Tentar novamente</Button>
        </div>
      </div>
    )
  }
  return <StudentEditForm key={`${tenantId}:${tenantUserId}`} initial={query.data} tenantId={tenantId} />
}

function PageHeading() {
  return <div className="space-y-3"><Link href="/dashboard/students" className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary-container"><ArrowLeft className="size-4" /> Voltar para Alunos</Link><h1 className="text-2xl font-bold">Editar aluno</h1></div>
}

function StudentEditLoading() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-7" role="status" aria-label="Carregando dados do aluno">
      <PageHeading />
      <div className="flex items-center gap-4 rounded-lg border border-border bg-surface-container/40 p-5 sm:p-6"><Skeleton className="size-16 shrink-0 rounded-full" /><div className="flex-1 space-y-3"><Skeleton className="h-4 w-44 max-w-full" /><Skeleton className="h-3 w-56 max-w-full" /></div></div>
      {[0, 1, 2].map((section) => <div key={section} className="space-y-4 rounded-lg border border-border bg-surface-container/40 p-5 sm:p-6"><Skeleton className="h-5 w-40" /><div className="grid gap-4 sm:grid-cols-2">{[0, 1, 2, 3].map((field) => <div key={field} className="space-y-2"><Skeleton className="h-3 w-24" /><Skeleton className="h-10 w-full" /></div>)}</div></div>)}
      <span className="sr-only">Carregando dados do aluno</span>
    </div>
  )
}
