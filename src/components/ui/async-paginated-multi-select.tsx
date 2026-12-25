"use client"

import { Combobox } from "@base-ui/react/combobox"
import { useInfiniteQuery, type QueryKey } from "@tanstack/react-query"
import { Check, ChevronDown, Loader2, RefreshCw, Search, X } from "lucide-react"
import { useEffect, useState } from "react"
import type { AsyncSelectOption, AsyncSelectPage } from "@/components/ui/async-paginated-select"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export interface AsyncMultiSelectOption extends AsyncSelectOption {
  unavailable?: boolean
}

interface Props {
  id: string
  label: string
  placeholder: string
  queryKey: QueryKey
  loadPage: (page: number, search: string, signal: AbortSignal) => Promise<AsyncSelectPage>
  value: AsyncMultiSelectOption[]
  onChange: (value: AsyncMultiSelectOption[]) => void
  excludedValues?: string[]
  maxValues?: number
  disabled?: boolean
  invalid?: boolean
  describedBy?: string
}

export function AsyncPaginatedMultiSelect({ id, label, placeholder, queryKey, loadPage, value,
  onChange, excludedValues = [], maxValues = 50, disabled, invalid, describedBy }: Props) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState("")
  const [search, setSearch] = useState("")
  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 250)
    return () => clearTimeout(timer)
  }, [input])
  const query = useInfiniteQuery({
    queryKey: [...queryKey, search],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) => loadPage(pageParam, search, signal),
    getNextPageParam: (last, _pages, page) => last.hasMore ? page + 1 : undefined,
    enabled: open && !disabled,
    retry: false,
    meta: { skipGlobalErrorToast: true },
  })
  const items = [...new Map(query.data?.pages.flatMap((page) => page.items).map((item) => [item.value, item]) ?? []).values()]
  const selectedIds = new Set(value.map((item) => item.value))

  return (
    <div className="space-y-2">
      {value.length > 0 && <ul aria-label={`${label} selecionados`} className="flex flex-wrap gap-2">
        {value.map((item) => <li key={item.value} className={cn("inline-flex max-w-full items-center gap-1 rounded border border-outline-variant bg-surface-container px-2 py-1 text-xs", item.unavailable && "border-error/60 text-error")}>
          <span className="min-w-0 break-words">{item.label}{item.unavailable && " (indisponível)"}</span>
          <Button type="button" variant="ghost" size="icon-xs" title={`Remover ${item.label}`} aria-label={`Remover ${item.label}`}
            disabled={disabled} onClick={() => onChange(value.filter((option) => option.value !== item.value))}><X className="size-3" /></Button>
        </li>)}
      </ul>}
      <Combobox.Root multiple items={items} value={value} filter={null} inputValue={input}
        onInputValueChange={setInput} open={open && !disabled} onOpenChange={setOpen} disabled={disabled}
        isItemEqualToValue={(item, selected) => item.value === selected.value}
        onValueChange={(next) => {
          if (next.length <= maxValues && next.every((item) => !excludedValues.includes(item.value))) onChange(next)
        }}>
        <Combobox.InputGroup className="relative flex h-10 items-center rounded-md border border-outline-variant bg-surface-container focus-within:border-primary-container focus-within:ring-2 focus-within:ring-primary-container/20">
          <Search className="pointer-events-none ml-3 size-4 shrink-0 text-on-surface-variant" aria-hidden="true" />
          <Combobox.Input id={id} placeholder={placeholder} maxLength={200} autoComplete="off" aria-label={label}
            aria-invalid={invalid} aria-describedby={describedBy}
            className="h-full min-w-0 flex-1 bg-transparent px-2 text-sm text-on-surface outline-none disabled:opacity-50" />
          <Combobox.Trigger title={`Abrir ${label.toLowerCase()}`} aria-label={`Abrir ${label.toLowerCase()}`} className="flex h-full w-10 shrink-0 items-center justify-center text-on-surface-variant"><ChevronDown className="size-4" /></Combobox.Trigger>
        </Combobox.InputGroup>
        <Combobox.Portal>
          <Combobox.Positioner sideOffset={4} align="start" className="z-50 max-w-[calc(100vw-2rem)]">
            <Combobox.Popup className="w-(--anchor-width) min-w-52 rounded-md border border-outline-variant bg-surface-container p-1.5 text-on-surface shadow-lg">
              <Combobox.List aria-label={label} className="max-h-56 overflow-y-auto overscroll-contain" onScroll={(event) => {
                const target = event.currentTarget
                if (target.scrollHeight - target.scrollTop - target.clientHeight < 48 && query.hasNextPage && !query.isFetching) void query.fetchNextPage()
              }}>
                {(item: AsyncSelectOption) => <Combobox.Item key={item.value} value={item}
                  disabled={excludedValues.includes(item.value) || (!selectedIds.has(item.value) && value.length >= maxValues)}
                  className="flex min-h-9 cursor-default items-center justify-between gap-3 rounded px-2 py-2 text-sm outline-none data-highlighted:bg-surface-container-high data-disabled:opacity-40">
                  <span className="min-w-0 flex-1 break-words">{item.label}</span><Combobox.ItemIndicator><Check className="size-4 shrink-0" /></Combobox.ItemIndicator>
                </Combobox.Item>}
              </Combobox.List>
              {query.isFetching && <p role="status" className="flex items-center gap-2 p-2 text-xs text-on-surface-variant"><Loader2 className="size-3 animate-spin" />Carregando opções...</p>}
              {query.isError && <div role="alert" className="space-y-2 p-2 text-xs text-error"><p>Não foi possível carregar as opções.</p><Button type="button" size="xs" variant="outline" onClick={() => void (query.isFetchNextPageError ? query.fetchNextPage() : query.refetch())}><RefreshCw />Tentar novamente</Button></div>}
              {query.isSuccess && !items.length && <p role="status" className="p-2 text-xs text-on-surface-variant">Nenhuma opção encontrada.</p>}
              {query.hasNextPage && !query.isFetching && <Button type="button" size="xs" variant="ghost" className="mt-1 w-full" onClick={() => void query.fetchNextPage()}>Carregar mais</Button>}
            </Combobox.Popup>
          </Combobox.Positioner>
        </Combobox.Portal>
      </Combobox.Root>
    </div>
  )
}
