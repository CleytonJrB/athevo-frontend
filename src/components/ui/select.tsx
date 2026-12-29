"use client"

import { Select as SelectPrimitive } from "@base-ui/react/select"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"

const Select = SelectPrimitive.Root
const SelectValue = SelectPrimitive.Value

function SelectTrigger({ className, children, ...props }: SelectPrimitive.Trigger.Props) {
  return <SelectPrimitive.Trigger data-slot="select-trigger" {...props}
    className={cn("flex h-10 w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-md border border-outline-variant bg-surface-container px-3 text-left text-sm text-on-surface outline-none transition-colors hover:border-primary-container/50 focus-visible:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container/20 disabled:pointer-events-none disabled:opacity-50 data-popup-open:border-primary-container [&_[data-slot=select-value]]:truncate", className)}>
    {children}
    <SelectPrimitive.Icon className="flex shrink-0 items-center text-on-surface-variant"><ChevronDown aria-hidden="true" className="size-4" /></SelectPrimitive.Icon>
  </SelectPrimitive.Trigger>
}
function SelectContent({ className, children, ...props }: SelectPrimitive.Popup.Props) {
  return <SelectPrimitive.Portal>
    <SelectPrimitive.Positioner sideOffset={6} align="start" alignItemWithTrigger={false} className="z-50 outline-none">
      <SelectPrimitive.Popup data-slot="select-content" {...props}
        className={cn("max-h-[min(24rem,var(--available-height))] w-(--anchor-width) min-w-40 overflow-hidden rounded-md border border-outline-variant bg-surface-container text-on-surface shadow-xl outline-none", className)}>
        <SelectPrimitive.List className="max-h-[min(24rem,var(--available-height))] overflow-y-auto overscroll-contain p-1">{children}</SelectPrimitive.List>
      </SelectPrimitive.Popup>
    </SelectPrimitive.Positioner>
  </SelectPrimitive.Portal>
}
function SelectItem({ className, children, ...props }: SelectPrimitive.Item.Props) {
  return <SelectPrimitive.Item data-slot="select-item" {...props}
    className={cn("relative flex min-h-9 cursor-pointer items-center rounded-sm py-2 pr-3 pl-8 text-sm outline-none select-none data-highlighted:bg-surface-container-high data-selected:text-primary-container data-disabled:pointer-events-none data-disabled:opacity-50", className)}>
    <SelectPrimitive.ItemIndicator className="absolute left-2 flex size-4 items-center justify-center"><Check aria-hidden="true" className="size-4" /></SelectPrimitive.ItemIndicator>
    <SelectPrimitive.ItemText className="min-w-0 break-words">{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
}

export { Select, SelectContent, SelectItem, SelectTrigger, SelectValue }
