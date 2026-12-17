import type { InstructorDocumentCategory } from "@/types/trainer"

export const trainerDocumentCategories: { label: string; value: InstructorDocumentCategory }[] = [
  { label: "Registro profissional", value: "professional-registration" },
  { label: "Diploma de graduação", value: "graduation-diploma" },
  { label: "Certificado de especialização", value: "specialization-certificate" },
  { label: "Certificado de curso", value: "course-certificate" },
]

export function validateTrainerDocument(file: File) {
  if (!["image/jpeg", "image/png"].includes(file.type) || file.size < 1 || file.size > 10 * 1024 * 1024) {
    throw new Error("Selecione uma imagem JPG ou PNG de até 10 MB.")
  }
}

export function todayLocalDate() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, "0")
  const day = String(now.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}
