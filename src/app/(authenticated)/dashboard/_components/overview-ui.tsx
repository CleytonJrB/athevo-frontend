import type { LucideIcon } from "lucide-react"
import type { ReactNode } from "react"
import { ArrowRight, CircleAlert, Inbox, RotateCw } from "lucide-react"
import Link from "next/link"

import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"

export function OverviewHeading({ title, subtitle, periodLabel }: { title: string; subtitle: string; periodLabel?: string }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold text-on-surface">{title}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{subtitle}</p>
      </div>
      {periodLabel && (
        <span className="rounded-md border border-outline-variant bg-surface-container-low px-3 py-1.5 text-xs text-on-surface-variant">
          Período: <strong className="font-medium text-on-surface">{periodLabel}</strong>
        </span>
      )}
    </header>
  )
}

export interface OverviewMetricItem {
  label: string
  icon: LucideIcon
  value?: string
  note?: string
  valueClassName?: string
  loading?: boolean
  error?: boolean
  onRetry?: () => void
}

export function OverviewMetrics({ items }: { items: OverviewMetricItem[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {items.map(({ label, icon: Icon, value, note, loading, error, onRetry, valueClassName }) => (
        <div
          key={label}
          className="flex min-h-32 flex-col justify-between rounded-md border border-outline-variant bg-surface-container-low p-4"
        >
          <div className="flex items-start justify-between gap-3">
            <span className="text-xs font-medium text-on-surface-variant">{label}</span>
            <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-container" />
          </div>
          {loading ? (
            <Skeleton className="h-8 w-24" />
          ) : error ? (
            <Button type="button" variant="ghost" size="sm" onClick={onRetry} className="w-fit px-0">
              <RotateCw aria-hidden="true" /> Tentar novamente
            </Button>
          ) : (
            <strong className={`text-2xl font-semibold tabular-nums ${valueClassName}`}>
              {value ?? "—"}
            </strong>
          )}
          <span className="text-xs text-on-surface-variant">
            {loading ? "Carregando" : error ? "Dados indisponíveis" : note ?? (value === undefined ? "Sem informações" : "Base atual")}
          </span>
        </div>
      ))}
    </div>
  )
}

export function OverviewPanel({
  title,
  icon: Icon,
  href,
  linkLabel,
  children,
  className,
}: {
  title: string
  icon: LucideIcon
  href?: string
  linkLabel?: string
  children: ReactNode
  className?: string
}) {
  return (
    <section className={`min-w-0 rounded-md border border-outline-variant bg-surface-container-low p-4 sm:p-5 ${className ?? ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-on-surface">
          <Icon aria-hidden="true" className="size-4 shrink-0 text-primary-container" />
          {title}
        </h2>
        {href && linkLabel && (
          <Button href={href} variant="ghost" size="sm" className="text-primary-container hover:text-primary-container">
            {linkLabel} <ArrowRight aria-hidden="true" />
          </Button>
        )}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function OverviewQuickLink({
  title,
  description,
  icon: Icon,
  href,
}: {
  title: string
  description: string
  icon: LucideIcon
  href: string
}) {
  return (
    <Link href={href} className="flex min-h-20 items-center gap-3 rounded-md border border-outline-variant bg-surface-container-low p-4 transition-colors hover:border-primary-container/60 hover:bg-surface-container">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary-container/10 text-primary-container">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <strong className="block text-sm font-semibold text-on-surface">{title}</strong>
        <span className="block text-xs text-on-surface-variant">{description}</span>
      </span>
      <ArrowRight aria-hidden="true" className="size-4 shrink-0 text-on-surface-variant" />
    </Link>
  )
}

export function OverviewPendingRow({
  title,
  detail,
  href,
  action,
}: {
  title: string
  detail: string
  href?: string
  action?: string
}) {
  return (
    <div className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-t border-outline-variant/60 py-3">
      <div className="min-w-0">
        <p className="text-sm font-medium text-on-surface">{title}</p>
        <p className="mt-0.5 text-xs text-on-surface-variant">{detail}</p>
      </div>
      {href && action && (
        <Button href={href} variant="outline" size="sm">{action}</Button>
      )}
    </div>
  )
}

export function OverviewEmpty({ message = "Sem informações para exibir no momento." }: { message?: string }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center gap-2 border-t border-outline-variant/60 py-6 text-center text-sm text-on-surface-variant">
      <Inbox aria-hidden="true" className="size-5" />
      <p>{message}</p>
    </div>
  )
}

export function OverviewError({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="flex min-h-32 flex-col items-center justify-center gap-2 border-t border-outline-variant/60 py-6 text-center text-sm text-on-surface-variant">
      <CircleAlert aria-hidden="true" className="size-5 text-red-400" />
      <p>Não foi possível carregar estes dados.</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RotateCw aria-hidden="true" /> Tentar novamente
      </Button>
    </div>
  )
}
