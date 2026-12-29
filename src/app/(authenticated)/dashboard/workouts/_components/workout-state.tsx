"use client"

import { useEffect, type ReactNode } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { AlertTriangle, Clock3, FileQuestion, Gauge, Inbox, RefreshCw, ShieldAlert, WifiOff, type LucideIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useWorkoutScope } from "@/hooks/use-workout-scope"
import { WorkoutServiceError } from "@/services/workouts-service"
import type { WorkoutStatus, WorkoutValidity } from "@/types/workout"
import { TenantRole } from "@/lib/tenant-role"

export function WorkoutLoading({ variant = "page" }: { variant?: "page" | "list" | "templates" }) {
  if (variant === "list") return <div className="space-y-2" role="status" aria-label="Carregando treinos">
    <span className="sr-only">Carregando treinos...</span>{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-14 w-full rounded-lg border border-border bg-surface" />)}
  </div>
  if (variant === "templates") return <div className="grid gap-4 md:grid-cols-2" role="status" aria-label="Carregando Templates">
    <span className="sr-only">Carregando Templates...</span>{Array.from({ length: 4 }, (_, i) => <div key={i} className="space-y-4 rounded-lg border border-border bg-surface p-5">
      <Skeleton className="h-5 w-3/4" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-1/2" /><Skeleton className="ml-auto h-8 w-32" />
    </div>)}
  </div>
  return <div className="space-y-4 py-6" role="status" aria-label="Carregando treinos">
    <span className="sr-only">Carregando treinos...</span>
    <Skeleton className="h-8 w-56" /><Skeleton className="h-24 w-full" />
    {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-20 w-full" />)}
  </div>
}
export function WorkoutMessage({ title, description, children, error = false, offline = false, icon }: {
  title: string; description: string; children?: ReactNode; error?: boolean; offline?: boolean; icon?: LucideIcon
}) {
  const Icon = icon ?? (offline ? WifiOff : error ? AlertTriangle : Inbox)
  return <div role={error ? "alert" : "status"} className="mx-auto my-8 flex w-full max-w-md flex-col items-center justify-center gap-3 rounded-lg border border-border bg-surface p-6 text-center sm:p-8">
    <div className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-border bg-surface-container text-primary-container"><Icon aria-hidden="true" className="size-5" /></div>
    <h2 className="text-base font-semibold">{title}</h2>
    <p className="max-w-full break-words text-xs leading-5 text-on-surface-variant">{description}</p>
    {children && <div className="mt-2 flex flex-wrap justify-center gap-2">{children}</div>}
  </div>
}
export function WorkoutError({ error, paused, onRetry, retrying = false, resource = "detail", backHref }: {
  error?: unknown; paused?: boolean; onRetry: () => void; retrying?: boolean; resource?: "workouts" | "own" | "own-detail" | "templates" | "detail"; backHref?: string
}) {
  const status = error instanceof WorkoutServiceError ? error.status : undefined
  const denied = status === 403 || status === 401
  const missingDetail = status === 404 && (resource === "detail" || resource === "own-detail")
  const Icon = paused ? WifiOff : status === 401 ? Clock3 : status === 403 ? ShieldAlert : status === 429 ? Gauge : missingDetail ? FileQuestion : status === 409 ? RefreshCw : AlertTriangle
  const title = paused ? "Você está offline" : status === 401 ? "Sessão expirada" : status === 403 ? "Acesso negado" : status === 429 ? "Limite de requisições atingido"
    : status === 409 ? "Conflito de versão" : missingDetail ? "Registro não encontrado" : resource === "templates" ? "Erro ao carregar Templates" : resource === "own" ? "Erro ao carregar seus treinos" : resource === "workouts" ? "Erro ao carregar treinos" : "Erro ao carregar detalhes"
  const description = paused ? "Verifique sua conexão com a internet e tente novamente."
    : status === 404 && resource === "own" ? "Seus treinos não estão disponíveis no momento. Tente novamente mais tarde."
    : missingDetail && resource === "own-detail" ? "Este treino não está disponível para você nesta academia."
    : status === 404 && !missingDetail ? "A listagem não está disponível no serviço. Confira se a API está atualizada e tente novamente. Isso não significa que não existam registros cadastrados."
    : missingDetail ? "O item solicitado não existe, foi removido ou não está disponível no seu escopo."
    : error instanceof Error ? error.message : "Não foi possível buscar os dados. Verifique a disponibilidade do serviço e tente novamente."
  return <WorkoutMessage error offline={paused} icon={Icon} title={title} description={description}>
    {status === 401 ? <Button href="/login">Fazer login</Button>
      : missingDetail && backHref ? <Button href={backHref}>Voltar para {backHref.includes("view=templates") ? "Templates" : "Treinos"}</Button>
      : !denied && <Button type="button" disabled={retrying || paused} onClick={onRetry}><RefreshCw className={retrying ? "animate-spin" : ""} />{retrying ? "Tentando novamente..." : "Tentar novamente"}</Button>}
  </WorkoutMessage>
}
export function WorkoutGate({ children, ownStudent = false }: { children: ReactNode; ownStudent?: boolean }) {
  const { loading, authenticated, allowed, sessionExpired, scope: { tenantId, userId, role } } = useWorkoutScope()
  const client = useQueryClient()
  const permitted = ownStudent ? role === TenantRole.Student : allowed
  useEffect(() => {
    if (!authenticated || !permitted) return
    // Do not retain this module's cache across logout, workspace changes or leaving the module.
    return () => client.removeQueries({ queryKey: ["workouts", tenantId, userId, role], type: "inactive" })
  }, [authenticated, permitted, client, tenantId, userId, role])
  if (loading) return <WorkoutLoading />
  if (sessionExpired) return <WorkoutMessage error icon={Clock3} title="Sessão expirada" description="Faça login novamente para continuar."><Button href="/login">Fazer login</Button></WorkoutMessage>
  if (!authenticated) return <WorkoutMessage error title="Não foi possível validar seu acesso" description="Confira a disponibilidade do serviço e a sua sessão antes de continuar.">
    <Button type="button" variant="outline" onClick={() => window.location.reload()}><RefreshCw />Recarregar</Button><Button href="/login" variant="outline">Entrar novamente</Button>
  </WorkoutMessage>
  if (!permitted) return <WorkoutMessage error icon={ShieldAlert} title="Acesso negado" description="Seu perfil atual não possui permissão para acessar esta área de treinos.">
    <Button href="/dashboard" variant="outline">Voltar para Visão Geral</Button>
  </WorkoutMessage>
  return children
}
export function WorkoutStatusBadge({ status, validity }: { status: WorkoutStatus; validity: WorkoutValidity | null }) {
  const label = status === "Draft" ? "Rascunho" : status === "Published" ? "Publicado" : "Arquivado"
  return <span className="inline-flex flex-wrap items-center gap-1.5 text-xs">
    <span className={`rounded border px-2 py-0.5 ${status === "Draft" ? "border-primary-container/30 bg-primary-container/10 text-primary-container" : status === "Published" ? "border-success/30 bg-success/10 text-success" : "border-border bg-surface-container text-on-surface-variant"}`}>{label}</span>
    {validity === "Expired" && <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-500">Expirado</span>}
  </span>
}
