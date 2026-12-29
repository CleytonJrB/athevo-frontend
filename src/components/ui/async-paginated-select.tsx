"use client"

import { Popover } from "@base-ui/react/popover"
import { useInfiniteQuery, type QueryKey } from "@tanstack/react-query"
import { Check, ChevronDown, Loader2, Search } from "lucide-react"
import { useEffect, useState, type UIEvent } from "react"

export interface AsyncSelectOption {
  value: string
  label: string
}

export interface AsyncSelectPage {
  items: AsyncSelectOption[]
  hasMore: boolean
}

interface AsyncPaginatedSelectProps {
  emptyOptionLabel: string
  emptyResultsLabel: string
  enabled?: boolean
  id: string
  invalid?: boolean
  listAriaLabel: string
  loadPage: (page: number, search: string, signal: AbortSignal) => Promise<AsyncSelectPage>
  loadingLabel: string
  onBlur?: () => void
  onChange: (value: string) => void
  onOptionChange?: (value: AsyncSelectOption | null) => void
  placeholder?: string
  queryKey: QueryKey
  searchAriaLabel: string
  searchPlaceholder: string
  selectedOption?: AsyncSelectOption
  selectedValueFallback: string
  value: string
}

export function AsyncPaginatedSelect({
  emptyOptionLabel,
  emptyResultsLabel,
  enabled = true,
  id,
  invalid,
  listAriaLabel,
  loadPage,
  loadingLabel,
  onBlur,
  onChange,
  onOptionChange,
  placeholder,
  queryKey,
  searchAriaLabel,
  searchPlaceholder,
  selectedOption,
  selectedValueFallback,
  value,
}: AsyncPaginatedSelectProps) {
  const [open, setOpen] = useState(false)
  const [searchInput, setSearchInput] = useState("")
  const [search, setSearch] = useState("")
  const [selected, setSelected] = useState<AsyncSelectOption | null>(null)

  useEffect(() => {
    const timeout = setTimeout(() => setSearch(searchInput.trim()), 250)
    return () => clearTimeout(timeout)
  }, [searchInput])

  const options = useInfiniteQuery({
    queryKey: [...queryKey, search],
    queryFn: ({ pageParam, signal }) => loadPage(pageParam, search, signal),
    initialPageParam: 1,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.hasMore ? lastPageParam + 1 : undefined,
    enabled: enabled && open,
  })
  const items = options.data?.pages.flatMap((page) => page.items) ?? []
  const selectedLabel = items.find((item) => item.value === value)?.label
    ?? (selected?.value === value ? selected.label : null)
    ?? (selectedOption?.value === value ? selectedOption.label : selectedValueFallback)

  function handleScroll(event: UIEvent<HTMLDivElement>) {
    const element = event.currentTarget
    if (element.scrollHeight - element.scrollTop - element.clientHeight < 48
      && options.hasNextPage && !options.isFetchingNextPage) {
      void options.fetchNextPage()
    }
  }

  function choose(option: AsyncSelectOption | null) {
    if (!enabled) return
    onChange(option?.value ?? "")
    onOptionChange?.(option)
    setSelected(option)
    setOpen(false)
  }

  return (
    // Portal focus guards must not become siblings in the parent's spacing layout.
    <div className="min-w-0">
    <Popover.Root open={open && enabled} onOpenChange={setOpen}>
      <Popover.Trigger
        id={id}
        type="button"
        disabled={!enabled}
        aria-invalid={invalid}
        aria-haspopup="listbox"
        onBlur={onBlur}
        className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-outline-variant bg-surface-container px-3 text-left text-sm text-on-surface outline-none focus-visible:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container/20 aria-invalid:border-destructive"
      >
        <span className="truncate">{value ? selectedLabel : placeholder ?? emptyOptionLabel}</span>
        <ChevronDown className="size-4 shrink-0 text-on-surface-variant" />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={4} align="start" className="z-50">
          <Popover.Popup className="w-(--anchor-width) min-w-56 rounded-md border border-outline-variant bg-surface-container p-2 text-on-surface shadow-lg outline-none">
            <div className="relative mb-2">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-on-surface-variant" />
              <input
                type="search"
                maxLength={200}
                autoComplete="off"
                aria-label={searchAriaLabel}
                placeholder={searchPlaceholder}
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                className="h-9 w-full rounded-md border border-outline-variant bg-surface pl-9 pr-2 text-sm outline-none focus:border-primary-container"
              />
            </div>
            <div role="listbox" aria-label={listAriaLabel} onScroll={handleScroll} className="max-h-56 overflow-y-auto">
              {!search && (
                <button type="button" role="option" aria-selected={!value} onClick={() => choose(null)}
                  className="flex w-full items-center justify-between rounded px-2 py-2 text-left text-sm hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none">
                  {emptyOptionLabel}{!value && <Check className="size-4" />}
                </button>
              )}
              {items.map((item) => (
                <button key={item.value} type="button" role="option"
                  aria-selected={value === item.value}
                  onClick={() => choose(item)}
                  className="flex w-full items-center justify-between gap-2 rounded px-2 py-2 text-left text-sm hover:bg-surface-container-high focus:bg-surface-container-high focus:outline-none">
                  <span className="truncate">{item.label}</span>
                  {value === item.value && <Check className="size-4 shrink-0" />}
                </button>
              ))}
              {options.isFetching && <p role="status" className="flex items-center gap-2 px-2 py-2 text-xs text-on-surface-variant"><Loader2 className="size-3 animate-spin" />{loadingLabel}</p>}
              {options.isError && <p role="alert" className="px-2 py-2 text-xs text-error">{options.error.message}</p>}
              {options.isSuccess && items.length === 0 && <p role="status" className="px-2 py-2 text-xs text-on-surface-variant">{emptyResultsLabel}</p>}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
    </div>
  )
}
