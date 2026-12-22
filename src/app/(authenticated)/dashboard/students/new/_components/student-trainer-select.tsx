"use client"

import { AsyncPaginatedSelect } from "@/components/ui/async-paginated-select"
import { listTrainers } from "@/services/trainers-service"

interface StudentTrainerSelectProps {
  enabled: boolean
  id: string
  invalid: boolean
  onBlur?: () => void
  onChange: (value: string) => void
  tenantId: string
  value: string
  selectedOption?: { value: string; label: string }
}

export function StudentTrainerSelect({
  enabled, id, invalid, onBlur, onChange, tenantId, value, selectedOption,
}: StudentTrainerSelectProps) {
  return (
    <AsyncPaginatedSelect
      id={id}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      invalid={invalid}
      enabled={enabled && Boolean(tenantId)}
      queryKey={["trainers", tenantId, "student-form", "active"]}
      loadPage={async (page, search, signal) => {
        const result = await listTrainers({
          active: true,
          page,
          pageSize: 25,
          search: search || undefined,
        }, signal)

        return {
          items: result.items.map((trainer) => ({
            value: trainer.tenantUserId,
            label: trainer.name,
          })),
          hasMore: result.page * result.pageSize < result.totalCount,
        }
      }}
      emptyOptionLabel="Nenhum professor"
      emptyResultsLabel="Nenhum professor ativo encontrado."
      loadingLabel="Carregando professores..."
      searchPlaceholder="Buscar professor..."
      searchAriaLabel="Buscar professor"
      listAriaLabel="Professores ativos"
      selectedValueFallback="Professor selecionado"
      selectedOption={selectedOption}
    />
  )
}
