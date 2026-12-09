export const trainerSpecialtyOptions = [
  { label: "Musculação Avançada", value: "advanced-strength" },
  { label: "Hipertrofia", value: "hypertrophy" },
  { label: "Treinamento Funcional", value: "functional-training" },
  { label: "Pilates Mat", value: "pilates-mat" },
  { label: "Cross Training", value: "cross-training" },
  { label: "Reabilitação Postural", value: "postural-rehabilitation" },
  { label: "Terceira Idade", value: "seniors" },
  { label: "Spinning", value: "spinning" },
  { label: "Corrida e Atletismo", value: "running-athletics" },
] as const

const trainerSpecialtyLabels = new Map<string, string>(
  trainerSpecialtyOptions.map(({ label, value }) => [value, label]),
)

export function formatTrainerSpecialties(value: string | null) {
  if (!value?.trim()) {
    return "Especialidade não informada"
  }

  return value
    .split(",")
    .map((code) => code.trim())
    .filter(Boolean)
    .map((code) => trainerSpecialtyLabels.get(code) ?? code)
    .join(", ")
}
