"use client"

import { Fragment, Suspense, type ComponentProps } from "react"
import Link from "next/link"
import { usePathname, useSearchParams } from "next/navigation"
import { useSession } from "next-auth/react"
import { Bell, Search } from "lucide-react"

import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Button } from "@/components/ui/button"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  dashboardRouteLabels,
  implementedDashboardRoutes,
} from "@/config/dashboard-navigation"
import { cn } from "@/lib/utils"
import { readWorkoutState, workoutLibraryHref } from "@/lib/workouts/workout-navigation"
import { TenantRole } from "@/lib/tenant-role"

export type AuthBreadcrumbItem = {
  label: string
  href?: string
}

function getRouteBreadcrumbs(pathname: string): AuthBreadcrumbItem[] {
  if (/^\/dashboard\/workouts\/(templates\/)?(new|[0-9a-f-]{36}(\/edit)?)\/?$/i.test(pathname)) {
    return [
      { label: "Athevo", href: "/dashboard" },
      { label: "Treinos", href: "/dashboard/workouts" },
      ...(pathname.includes("/templates/") ? [{ label: "Templates", href: "/dashboard/workouts?view=templates" }] : []),
      { label: pathname.endsWith("/new") ? pathname.includes("/templates/") ? "Novo Template" : "Novo treino"
        : pathname.endsWith("/edit") ? pathname.includes("/templates/") ? "Editar Template" : "Editar treino" : pathname.includes("/templates/") ? "Detalhes do Template" : "Detalhes da ficha" },
    ]
  }
  if (/^\/dashboard\/exercises\/[^/]+\/edit\/?$/.test(pathname)) {
    return [
      { label: "Athevo", href: "/dashboard" },
      { label: "Exercícios", href: "/dashboard/exercises" },
      { label: "Editar exercício" },
    ]
  }
  if (/^\/dashboard\/students\/[^/]+\/edit\/?$/.test(pathname)) {
    return [
      { label: "Athevo", href: "/dashboard" },
      { label: "Alunos", href: "/dashboard/students" },
      { label: "Editar aluno" },
    ]
  }

  if (
    pathname.startsWith("/dashboard/") &&
    !implementedDashboardRoutes.has(pathname)
  ) {
    return [
      { label: "Athevo", href: "/dashboard" },
      { label: "Sistema" },
      { label: "404 Erro" },
    ]
  }

  const segments = pathname.split("/").filter(Boolean)
  const visibleSegments =
    segments[0] === "dashboard" && segments.length > 1
      ? segments.slice(1)
      : segments
  const baseSegments = segments.length === visibleSegments.length ? [] : ["dashboard"]

  return [
    { label: "Athevo", href: "/dashboard" },
    ...visibleSegments.map((segment, index) => {
      const href = `/${[...baseSegments, ...visibleSegments.slice(0, index + 1)].join("/")}`
      const label = dashboardRouteLabels[href]

      return {
        label: label ?? segment.replace(/-/g, " "),
        // Only registered pages are links; a URL segment may just be a folder.
        href: label ? href : undefined,
      }
    }),
  ]
}

function BreadcrumbTrail({ items }: { items: AuthBreadcrumbItem[] }) {
  return <Breadcrumb aria-label="Caminho de navegação" className="min-w-0">
    <BreadcrumbList className="flex-nowrap gap-2 text-xs font-medium text-on-surface-variant">
      {items.map((item, index) => {
        const current = index === items.length - 1
        return <Fragment key={`${item.href ?? item.label}-${index}`}>
          {index > 0 && <BreadcrumbSeparator className="hidden shrink-0 sm:block" />}
          <BreadcrumbItem className={cn("min-w-0", !current && "hidden sm:inline-flex")}>
            {current ? <BreadcrumbPage className="truncate font-semibold text-primary-container" title={item.label}>{item.label}</BreadcrumbPage>
              : item.href ? <BreadcrumbLink render={<Link href={item.href} />} className="truncate hover:text-primary-container" title={item.label}>{item.label}</BreadcrumbLink>
              : <span className="truncate" title={item.label}>{item.label}</span>}
          </BreadcrumbItem>
        </Fragment>
      })}
    </BreadcrumbList>
  </Breadcrumb>
}

function WorkoutBreadcrumbs({ pathname }: { pathname: string }) {
  const params = useSearchParams()
  const { data: session } = useSession()
  const state = readWorkoutState(params)
  if (session?.user.role === TenantRole.Student) return <BreadcrumbTrail items={[
    { label: "Athevo", href: "/dashboard" },
    { label: "Meus Treinos", href: `/dashboard/workouts${state.page > 1 ? `?page=${state.page}` : ""}` },
    ...(pathname === "/dashboard/workouts" ? [] : [{ label: "Detalhes do treino" }]),
  ]} />
  const items: AuthBreadcrumbItem[] = [
    { label: "Athevo", href: "/dashboard" },
    { label: "Treinos", href: workoutLibraryHref({ ...state, view: "workouts" }) },
  ]
  if (pathname === "/dashboard/workouts") {
    if (state.view === "templates") items.push({ label: "Templates" })
  } else {
    const template = pathname.includes("/templates/")
    if (template) items.push({ label: "Templates", href: workoutLibraryHref({ ...state, view: "templates" }) })
    items.push({ label: pathname.endsWith("/new") ? template ? "Novo Template" : "Novo treino"
      : pathname.endsWith("/edit") ? template ? "Editar Template" : "Editar treino" : template ? "Detalhes do Template" : "Detalhes da ficha" })
  }
  return <BreadcrumbTrail items={items} />
}

export interface AuthenticatedHeaderProps {
  /** Ancestors may have links; the final item always represents the current page. */
  breadcrumbs?: [AuthBreadcrumbItem, ...AuthBreadcrumbItem[]]
  searchProps?: Omit<ComponentProps<"input">, "type" | "className">
  onNotificationsClick?: () => void
  hasUnreadNotifications?: boolean
  className?: string
}

export function AuthenticatedHeader({
  breadcrumbs,
  searchProps,
  onNotificationsClick,
  hasUnreadNotifications = false,
  className,
}: AuthenticatedHeaderProps = {}) {
  const pathname = usePathname()
  const items = breadcrumbs ?? getRouteBreadcrumbs(pathname)

  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-outline-variant bg-surface-glass px-4 backdrop-blur-md md:px-6",
        className,
      )}
    >
      <div className="flex min-w-0 items-center gap-2">
        <SidebarTrigger
          aria-label="Alternar menu lateral"
          className="-ml-2 shrink-0 text-on-surface-variant hover:bg-surface-container-high hover:text-primary-container"
        />
        {!breadcrumbs && (pathname === "/dashboard/workouts" || /^\/dashboard\/workouts\/(templates\/)?(new|[0-9a-f-]{36}(\/edit)?)\/?$/i.test(pathname))
          ? <Suspense fallback={<BreadcrumbTrail items={items} />}><WorkoutBreadcrumbs pathname={pathname} /></Suspense>
          : <BreadcrumbTrail items={items} />}
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <div className="relative hidden lg:block">
          <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-on-surface-variant" />
          <input
            type="search"
            aria-label="Buscar no sistema"
            placeholder="Buscar..."
            disabled={!searchProps}
            {...searchProps}
            className="h-9 w-48 rounded-[6px] border border-outline-variant bg-surface-container py-1.5 pr-4 pl-10 text-sm text-on-surface outline-none transition-[border-color,box-shadow] placeholder:text-on-surface-variant focus:border-primary-container focus:ring-2 focus:ring-primary-container/20 disabled:cursor-not-allowed lg:w-64"
          />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={hasUnreadNotifications ? "Notificações não lidas" : "Notificações"}
          disabled={!onNotificationsClick}
          onClick={onNotificationsClick}
          className="relative rounded-full text-on-surface-variant hover:bg-surface-container-high hover:text-primary-container"
        >
          <Bell aria-hidden="true" className="size-5" />
          {hasUnreadNotifications && (
            <span className="absolute top-1 right-1 size-2 rounded-full border border-surface bg-primary-container" />
          )}
        </Button>
      </div>
    </header>
  )
}
