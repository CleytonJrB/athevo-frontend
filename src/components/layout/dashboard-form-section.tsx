import type { ComponentProps } from "react"
import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

interface DashboardFormSectionProps extends ComponentProps<"section"> {
  description?: string
  icon: LucideIcon
  title: string
}

export function DashboardFormSection({
  children,
  className,
  description,
  icon: Icon,
  title,
  ...props
}: DashboardFormSectionProps) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-xl border border-border bg-surface-glass p-6 shadow-xl shadow-black/10 backdrop-blur-xl",
        className,
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className="absolute inset-y-0 left-0 w-1 bg-primary-container/50"
      />
      <div className="mb-6 border-b border-border pb-4">
        <h2 className="flex items-center gap-2 text-xl font-semibold text-on-surface">
          <Icon aria-hidden="true" className="size-5 text-primary-container" />
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm text-on-surface-variant">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}
