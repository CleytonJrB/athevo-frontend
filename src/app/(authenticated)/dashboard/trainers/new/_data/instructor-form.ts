import * as yup from "yup"

import { trainerSpecialtyOptions } from "@/lib/trainer-options"

import { validarCNPJ, validarCPF } from "@/lib/utils"

export type InstructorDocumentType = "cpf" | "cnpj"

export interface InstructorFormData {
  councilState: string
  councilType: string
  department: string
  document: string
  documentType: InstructorDocumentType
  email: string
  firstName: string
  jobTitle: string
  lastName: string
  phone: string
  professionalRegistration: string
  shift: string
  specialties: string[]
  technicalProfile: string
  weekendAvailable: boolean
  weeklyHours: number
}

export const instructorFormSchema: yup.ObjectSchema<InstructorFormData> = yup.object({
  councilState: yup.string().defined(),
  councilType: yup.string().defined(),
  department: yup.string().required("Selecione o departamento"),
  document: yup
    .string()
    .required("Informe o documento fiscal")
    .test("valid-document", "Informe um documento válido", function (value) {
      if (!value) return false
      return this.parent.documentType === "cnpj"
        ? validarCNPJ(value)
        : validarCPF(value)
    }),
  documentType: yup
    .mixed<InstructorDocumentType>()
    .oneOf(["cpf", "cnpj"])
    .required(),
  email: yup
    .string()
    .trim()
    .email("Informe um e-mail válido")
    .required("O e-mail é obrigatório"),
  firstName: yup
    .string()
    .trim()
    .min(2, "Informe pelo menos 2 caracteres")
    .max(100, "Informe no máximo 100 caracteres")
    .required("O nome é obrigatório"),
  jobTitle: yup.string().trim().max(120, "Informe no máximo 120 caracteres").defined(),
  lastName: yup
    .string()
    .trim()
    .min(2, "Informe pelo menos 2 caracteres")
    .max(100, "Informe no máximo 100 caracteres")
    .required("O sobrenome é obrigatório"),
  phone: yup
    .string()
    .test("valid-phone", "Informe um telefone válido", (value) => {
      const digits = value?.replace(/\D/g, "") ?? ""
      return !digits || /^\d{10,11}$/.test(digits)
    })
    .defined(),
  professionalRegistration: yup.string().trim().max(40).defined(),
  shift: yup.string().required("Selecione o turno principal"),
  specialties: yup.array().of(yup.string().required()).max(9).defined(),
  technicalProfile: yup.string().required("Selecione o perfil técnico"),
  weekendAvailable: yup.boolean().defined(),
  weeklyHours: yup
    .number()
    .typeError("Informe as horas semanais")
    .integer("Informe um número inteiro")
    .min(1, "O mínimo é 1 hora semanal")
    .max(168, "O máximo é 168 horas semanais")
    .required("Informe as horas semanais"),
}).test("professional-registration", function (value) {
  const fields = [
    value.councilType?.trim(),
    value.professionalRegistration?.trim(),
    value.councilState?.trim(),
  ]
  const filled = fields.filter(Boolean).length
  if (filled === 0 || filled === fields.length) return true
  return this.createError({
    message: "Informe conselho, número e UF ou deixe os três campos vazios",
    path: "professionalRegistration",
  })
})

export const instructorFormDefaultValues: InstructorFormData = {
  councilState: "",
  councilType: "",
  department: "strength-conditioning",
  document: "",
  documentType: "cpf",
  email: "",
  firstName: "",
  jobTitle: "",
  lastName: "",
  phone: "",
  professionalRegistration: "",
  shift: "full-time",
  specialties: [],
  technicalProfile: "strength",
  weekendAvailable: false,
  weeklyHours: 40,
}

export const technicalProfiles = [
  {
    description: "Prescrição de treinos, biomecânica e acompanhamento em sala de pesos.",
    label: "Instrutor de Musculação",
    value: "strength",
  },
  {
    description: "Gestão de turmas de spinning, ritmos, lutas, jump e ginástica.",
    label: "Aulas Coletivas",
    value: "group-classes",
  },
  {
    description: "Atendimento individualizado e gestão de agenda própria.",
    label: "Personal Trainer",
    value: "personal",
  },
  {
    description: "Bioimpedância, testes cardiorrespiratórios, anamnese e laudos.",
    label: "Avaliador Físico",
    value: "assessment",
  },
] as const

export const specialtyOptions = trainerSpecialtyOptions

export const stateOptions = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT",
  "MS", "MG", "PA", "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO",
  "RR", "SC", "SP", "SE", "TO",
] as const
