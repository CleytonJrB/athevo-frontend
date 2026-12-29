"use client"

import type { ReactNode } from "react"
import { Input } from "@/components/ui/input"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip"
import type { WorkoutFormErrors } from "@/lib/workouts/workout-form"

export const workoutInputStyle = "h-8 border-border bg-surface-container text-xs text-on-surface shadow-none placeholder:text-on-surface-variant"
export function WorkoutFormField({ id, path, label, value, onChange, errors, disabled, maxLength, multiline, numeric, max, min, labelHidden, placeholder }: {
  id: string; path: string; label: string; value: string; onChange: (value: string) => void; errors: WorkoutFormErrors
  disabled?: boolean; maxLength?: number; multiline?: boolean; numeric?: boolean; min?: number; max?: number
  labelHidden?: boolean; placeholder?: string
}) {
  const error = errors[path]
  return <Field data-invalid={Boolean(error)} className="relative min-w-0 gap-1.5">
    <FieldLabel htmlFor={id} className={labelHidden ? "sr-only top-0 left-0 max-w-full" : "min-w-0 max-w-full flex-wrap break-words text-[11px] font-normal text-on-surface-variant"}>{label}</FieldLabel>
    {multiline ? <textarea id={id} value={value} rows={1} placeholder={placeholder} maxLength={maxLength} disabled={disabled} onChange={(e) => onChange(e.target.value)}
      aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} data-error-path={path}
      className="min-h-8 w-full resize-y rounded-md border border-border bg-surface-container px-3 py-1.5 text-xs text-on-surface outline-none placeholder:text-on-surface-variant focus-visible:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container/20 disabled:opacity-50 aria-invalid:border-red-500" />
      : <Input id={id} value={value} type={numeric ? "number" : "text"} inputMode={numeric ? "numeric" : undefined} min={min} max={max} step={numeric ? 1 : undefined}
        maxLength={maxLength} placeholder={placeholder} disabled={disabled} onChange={(e) => onChange(e.target.value)} autoComplete="off"
        aria-invalid={Boolean(error)} aria-describedby={error ? `${id}-error` : undefined} data-error-path={path} className={workoutInputStyle} />}
    <FieldError id={`${id}-error`} className="text-xs text-red-500">{error}</FieldError>
  </Field>
}
export function WorkoutIconButton({ label, href, onClick, disabled, destructive = false, size = "icon-xs", children }: {
  label: string; href?: string; onClick?: () => void; disabled?: boolean; destructive?: boolean; size?: "icon-xs" | "icon"; children: ReactNode
}) {
  const className = destructive ? "text-on-surface-variant hover:text-red-500" : "text-on-surface-variant hover:text-primary-container"
  return <Tooltip><TooltipTrigger render={href
    ? <Button href={href} variant="ghost" size={size} aria-label={label} className={className} />
    : <Button type="button" variant="ghost" size={size} disabled={disabled} onClick={onClick} aria-label={label} className={className} />}>{children}</TooltipTrigger>
    <TooltipContent>{label}</TooltipContent></Tooltip>
}
