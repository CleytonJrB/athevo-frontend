"use client"

import Image from "next/image"
import { useRouter } from "next/navigation"
import { useSession } from "next-auth/react"
import { useRef, useState } from "react"
import { yupResolver } from "@hookform/resolvers/yup"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import {
  BadgeCheck,
  Camera,
  Check,
  ClipboardCheck,
  Clock3,
  CloudUpload,
  Dumbbell,
  FolderOpen,
  Loader2,
  Save,
  Trash2,
  UserRound,
  UsersRound,
} from "lucide-react"
import { Controller, useForm, useWatch } from "react-hook-form"

import { AuthenticatedCommonTitle } from "@/components/layout/authenticated-common-title"
import { DashboardFormSection } from "@/components/layout/dashboard-form-section"
import { SelectInput } from "@/components/layout/select-input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { appToast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import {
  createInstructorInvitation,
  uploadTrainerDocument,
  uploadTrainerPhoto,
} from "@/services/trainers-service"

import { InstructorDocumentPicker, type PendingInstructorDocument } from "./instructor-document-picker"

import {
  instructorFormDefaultValues,
  instructorFormSchema,
  specialtyOptions,
  stateOptions,
  technicalProfiles,
  type InstructorDocumentType,
  type InstructorFormData,
} from "../_data/instructor-form"

const inputClassName =
  "h-10 border-outline-variant bg-surface-container text-on-surface shadow-none placeholder:text-on-surface-variant focus-visible:border-primary-container focus-visible:ring-primary-container/20"
const selectClassName =
  "h-10 border-outline-variant bg-surface-container text-on-surface shadow-none focus:border-primary-container focus:ring-primary-container/20"

const profileIcons = [Dumbbell, UsersRound, UserRound, ClipboardCheck]
function formatPhone(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 11)
  if (!digits) return ""
  if (digits.length < 3) return `(${digits}`
  if (digits.length < 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`
  if (digits.length <= 10) {
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
  }
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
}

function formatFiscalDocument(value: string, type: InstructorDocumentType) {
  const limit = type === "cpf" ? 11 : 14
  const digits = value.replace(/\D/g, "").slice(0, limit)

  if (type === "cpf") {
    return digits
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d)/, "$1.$2")
      .replace(/(\d{3})(\d{1,2})$/, "$1-$2")
  }

  return digits
    .replace(/(\d{2})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1.$2")
    .replace(/(\d{3})(\d)/, "$1/$2")
    .replace(/(\d{4})(\d{1,2})$/, "$1-$2")
}

export function InstructorCreateForm() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { data: session } = useSession()
  const photoInputRef = useRef<HTMLInputElement>(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [photo, setPhoto] = useState<{ dataUrl: string; file: File } | null>(null)
  const [documents, setDocuments] = useState<PendingInstructorDocument[]>([])
  const {
    clearErrors,
    control,
    handleSubmit,
    register,
    reset,
    setValue,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<InstructorFormData>({
    defaultValues: instructorFormDefaultValues,
    mode: "onTouched",
    resolver: yupResolver(instructorFormSchema),
  })
  const documentType = useWatch({ control, name: "documentType" })
  const document = useWatch({ control, name: "document" })
  const phone = useWatch({ control, name: "phone" })

  function requestCancel() {
    if (isDirty || photo || documents.length > 0) {
      setCancelDialogOpen(true)
      return
    }
    router.push("/dashboard/trainers")
  }

  function changeDocumentType(type: InstructorDocumentType) {
    setValue("documentType", type, { shouldDirty: true, shouldValidate: true })
    setValue("document", "", { shouldDirty: true })
    clearErrors("document")
  }

  function handlePhoto(file?: File) {
    if (!file) return
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      appToast.warning("Formato não suportado", "Selecione uma imagem JPG, PNG ou WebP.")
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      appToast.warning("Imagem muito grande", "A foto deve ter no máximo 5 MB.")
      return
    }

    const reader = new FileReader()
    reader.addEventListener("load", () => {
      if (typeof reader.result === "string") {
        setPhoto({ dataUrl: reader.result, file })
      }
    })
    reader.addEventListener("error", () => {
      appToast.error(new Error("Não foi possível visualizar a imagem."), {
        title: "Erro ao carregar foto",
      })
    })
    reader.readAsDataURL(file)
  }

  function removePhoto() {
    setPhoto(null)
    if (photoInputRef.current) photoInputRef.current.value = ""
  }

  const invitationMutation = useMutation({
    mutationFn: createInstructorInvitation,
    meta: {
      errorFallback: "Não foi possível enviar o convite. Tente novamente.",
      errorTitle: "Erro ao cadastrar professor",
    },
  })

  async function onSubmit(data: InstructorFormData) {
    try {
      const result = await invitationMutation.mutateAsync({
        councilState: data.councilState || undefined,
        councilType: data.councilType || undefined,
        department: data.department,
        document: data.document,
        documentType: data.documentType,
        email: data.email.trim(),
        firstName: data.firstName.trim(),
        jobTitle: data.jobTitle.trim() || undefined,
        lastName: data.lastName.trim(),
        phone: data.phone || undefined,
        primaryShift: data.shift,
        professionalRegistration: data.professionalRegistration.trim() || undefined,
        specialties: data.specialties,
        technicalProfile: data.technicalProfile,
        weekendAvailable: data.weekendAvailable,
        weeklyHours: data.weeklyHours,
      })

      let photoFailed = false
      if (photo) {
        try {
          await uploadTrainerPhoto(result.tenantUserId, photo.file)
        } catch {
          photoFailed = true
          const retryFile = photo.file
          appToast.action("Professor cadastrado, mas a foto não foi enviada", {
            description: "O convite foi criado normalmente. Você pode tentar a foto novamente.",
            label: "Reenviar foto",
            onAction: () => {
              void uploadTrainerPhoto(result.tenantUserId, retryFile)
                .then(async () => {
                  await queryClient.invalidateQueries({
                    queryKey: ["trainers", session?.user.tenantId],
                  })
                  appToast.success("Foto enviada")
                })
                .catch((retryError) => appToast.error(retryError, {
                  title: "Erro ao reenviar foto",
                }))
            },
          })
        }
      }

      const failedDocuments: PendingInstructorDocument[] = []
      for (const item of documents) {
        try {
          await uploadTrainerDocument(result.tenantUserId, item.file, item.category, item.expiresOn)
        } catch {
          failedDocuments.push(item)
        }
      }
      if (failedDocuments.length > 0) {
        appToast.action("Professor cadastrado, mas houve falha nos documentos", {
          description: `${failedDocuments.length} imagem(ns) não enviada(s). O convite foi criado normalmente.`,
          label: "Reenviar",
          onAction: () => {
            void Promise.allSettled(failedDocuments.map((item) =>
              uploadTrainerDocument(result.tenantUserId, item.file, item.category, item.expiresOn),
            )).then((results) => {
              const failed = results.filter((item) => item.status === "rejected").length
              if (failed) appToast.warning("Envio incompleto", `${failed} imagem(ns) ainda não foram enviadas. Reabra o perfil para tentar novamente.`)
              else appToast.success("Documentos enviados")
            })
          },
        })
      }

      await queryClient.invalidateQueries({
        queryKey: ["trainers", session?.user.tenantId],
      })
      reset(instructorFormDefaultValues)
      setPhoto(null)
      setDocuments([])
      if (!photoFailed && failedDocuments.length === 0) {
        appToast.success(
          "Convite enviado",
          "O professor receberá as instruções para ativar o acesso.",
        )
      }
      router.push("/dashboard/trainers")
      router.refresh()
    } catch (error) {
      appToast.error(error, { title: "Erro ao cadastrar professor" })
    }
  }

  return (
    <>
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <AuthenticatedCommonTitle
            title="Cadastrar Novo Professor"
            subTitle="Adicione um novo membro ao corpo docente e à equipe técnica."
          />
          <div className="flex w-full items-center gap-3 sm:w-auto">
            <Button
              type="button"
              variant="outline"
              className="h-10 flex-1 border-outline-variant bg-transparent px-4 text-on-surface hover:bg-surface-container-high sm:flex-none"
              onClick={requestCancel}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={isSubmitting || invitationMutation.isPending}
              className="h-10 flex-1 bg-primary-container px-4 font-semibold text-black shadow-[0_4px_14px_rgba(250,204,21,0.18)] hover:bg-primary-container/90 sm:flex-none"
            >
              {isSubmitting ? (
                <Loader2 aria-hidden="true" className="animate-spin" />
              ) : (
                <Save aria-hidden="true" />
              )}
              {isSubmitting ? "Salvando professor..." : "Cadastrar Professor"}
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          <div className="space-y-6 xl:col-span-2">
            <DashboardFormSection icon={UserRound} title="Dados Pessoais">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field data-invalid={Boolean(errors.firstName)}>
                  <FieldLabel htmlFor="instructor-first-name">Nome</FieldLabel>
                  <Input
                    id="instructor-first-name"
                    autoComplete="given-name"
                    placeholder="Ex: Roberto"
                    className={inputClassName}
                    aria-invalid={Boolean(errors.firstName)}
                    {...register("firstName")}
                  />
                  <FieldError errors={[errors.firstName]} />
                </Field>

                <Field data-invalid={Boolean(errors.lastName)}>
                  <FieldLabel htmlFor="instructor-last-name">Sobrenome</FieldLabel>
                  <Input
                    id="instructor-last-name"
                    autoComplete="family-name"
                    placeholder="Ex: Miranda de Castro"
                    className={inputClassName}
                    aria-invalid={Boolean(errors.lastName)}
                    {...register("lastName")}
                  />
                  <FieldError errors={[errors.lastName]} />
                </Field>

                <Field data-invalid={Boolean(errors.email)}>
                  <FieldLabel htmlFor="instructor-email">E-mail Corporativo</FieldLabel>
                  <Input
                    id="instructor-email"
                    type="email"
                    autoComplete="email"
                    placeholder="professor@academia.com"
                    className={inputClassName}
                    aria-invalid={Boolean(errors.email)}
                    {...register("email")}
                  />
                  <FieldError errors={[errors.email]} />
                </Field>

                <Field data-invalid={Boolean(errors.phone)}>
                  <FieldLabel htmlFor="instructor-phone">Telefone / WhatsApp</FieldLabel>
                  <Input
                    id="instructor-phone"
                    type="tel"
                    autoComplete="tel"
                    placeholder="(85) 99999-9999"
                    className={inputClassName}
                    aria-invalid={Boolean(errors.phone)}
                    {...register("phone")}
                    value={formatPhone(phone)}
                    onChange={(event) =>
                      setValue("phone", event.target.value.replace(/\D/g, "").slice(0, 11), {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                  />
                  <FieldError errors={[errors.phone]} />
                </Field>

                <div className="md:col-span-2">
                  <div className="mb-3 flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                    <p className="text-sm font-medium text-on-surface">Tipo de Documento Fiscal</p>
                    <div className="inline-flex w-fit rounded-lg border border-outline-variant bg-surface-container-lowest p-1">
                      {(["cpf", "cnpj"] as const).map((type) => (
                        <Button
                          key={type}
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-pressed={documentType === type}
                          className={cn(
                            "px-3 text-xs text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface",
                            documentType === type && "bg-primary-container text-black hover:bg-primary-container/90 hover:text-black",
                          )}
                          onClick={() => changeDocumentType(type)}
                        >
                          {type === "cpf" ? "CPF (Pessoa Física)" : "CNPJ (PJ / MEI)"}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <Field data-invalid={Boolean(errors.document)}>
                      <FieldLabel htmlFor="instructor-document">
                        {documentType === "cpf" ? "CPF" : "CNPJ"}
                      </FieldLabel>
                      <Input
                        id="instructor-document"
                        inputMode="numeric"
                        placeholder={documentType === "cpf" ? "000.000.000-00" : "00.000.000/0001-00"}
                        className={cn(inputClassName, "font-mono")}
                        aria-invalid={Boolean(errors.document)}
                        {...register("document")}
                        value={formatFiscalDocument(document, documentType)}
                        onChange={(event) =>
                          setValue("document", event.target.value.replace(/\D/g, ""), {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                        }
                      />
                      <FieldError errors={[errors.document]} />
                    </Field>

                  </div>
                </div>
              </div>
            </DashboardFormSection>

            <DashboardFormSection icon={BadgeCheck} title="Perfil Profissional e Habilitação">
              <Field data-invalid={Boolean(errors.technicalProfile)}>
                <FieldLabel>Perfil Técnico Principal</FieldLabel>
                <Controller
                  name="technicalProfile"
                  control={control}
                  render={({ field }) => (
                    <RadioGroup
                      name={field.name}
                      value={field.value}
                      inputRef={field.ref}
                      aria-label="Perfil técnico principal"
                      className="grid grid-cols-1 gap-3 md:grid-cols-2"
                      onBlur={field.onBlur}
                      onValueChange={field.onChange}
                    >
                      {technicalProfiles.map((profile, index) => {
                        const Icon = profileIcons[index]
                        return (
                          <label
                            key={profile.value}
                            htmlFor={`technical-profile-${profile.value}`}
                            className="relative cursor-pointer overflow-hidden rounded-lg"
                          >
                            <RadioGroupItem
                              id={`technical-profile-${profile.value}`}
                              value={profile.value}
                              variant="card"
                            />
                            <span className="flex min-h-28 flex-col rounded-lg border border-outline-variant bg-surface-container-lowest p-4 text-on-surface transition-colors hover:border-outline peer-focus-visible:border-primary-container peer-focus-visible:ring-2 peer-focus-visible:ring-primary-container/30 peer-data-checked:border-primary-container peer-data-checked:bg-primary-container/10">
                              <span className="flex items-center gap-2 font-semibold">
                                {Icon && <Icon aria-hidden="true" className="size-4 text-primary-container" />}
                                {profile.label}
                              </span>
                              <span className="mt-2 text-xs leading-relaxed text-on-surface-variant">
                                {profile.description}
                              </span>
                            </span>
                          </label>
                        )
                      })}
                    </RadioGroup>
                  )}
                />
                <FieldError errors={[errors.technicalProfile]} />
              </Field>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="instructor-job-title">Cargo / Função</FieldLabel>
                  <Input
                    id="instructor-job-title"
                    placeholder="Ex: Professor Pleno de Musculação"
                    className={inputClassName}
                    {...register("jobTitle")}
                  />
                </Field>
                <Field data-invalid={Boolean(errors.department)}>
                  <FieldLabel htmlFor="instructor-department">Departamento</FieldLabel>
                  <SelectInput
                    id="instructor-department"
                    className={selectClassName}
                    aria-invalid={Boolean(errors.department)}
                    {...register("department")}
                  >
                    <option value="strength-conditioning">Musculação e Condicionamento</option>
                    <option value="group-classes">Coletivas e Dança</option>
                    <option value="martial-arts">Lutas e Artes Marciais</option>
                    <option value="assessment-rehab">Avaliação e Fisioterapia</option>
                    <option value="aquatics">Natação e Aquáticos</option>
                  </SelectInput>
                  <FieldError errors={[errors.department]} />
                </Field>
              </div>

              <Field className="mt-5">
                <FieldLabel>Especialidades</FieldLabel>
                <Controller
                  name="specialties"
                  control={control}
                  render={({ field }) => (
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Especialidades">
                      {specialtyOptions.map((specialty) => {
                        const selected = field.value.includes(specialty.value)
                        return (
                          <Button
                            key={specialty.value}
                            type="button"
                            variant="outline"
                            size="sm"
                            aria-pressed={selected}
                            className={cn(
                              "rounded-full border-outline-variant bg-surface-container-lowest px-3 text-xs text-on-surface-variant hover:border-outline hover:bg-surface-container-high hover:text-on-surface",
                              selected && "border-primary-container bg-primary-container/10 text-primary-container hover:border-primary-container hover:bg-primary-container/15 hover:text-primary-container",
                            )}
                            onClick={() => {
                              const next = selected
                                ? field.value.filter((item) => item !== specialty.value)
                                : [...field.value, specialty.value]
                              field.onChange(next)
                            }}
                          >
                            {selected && <Check aria-hidden="true" />}
                            {specialty.label}
                          </Button>
                        )
                      })}
                    </div>
                  )}
                />
              </Field>

              <div className="mt-5">
                <p className="mb-2 text-sm font-medium text-on-surface">Registro Profissional</p>
                <Field data-invalid={Boolean(errors.professionalRegistration)}>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
                    <div className="md:col-span-3">
                      <SelectInput
                        aria-label="Tipo de conselho"
                        aria-invalid={Boolean(errors.professionalRegistration)}
                        className={selectClassName}
                        {...register("councilType")}
                      >
                        <option value="">Sem registro</option>
                        <option value="cref">CREF</option>
                        <option value="confef">CONFEF</option>
                        <option value="other">Outro</option>
                      </SelectInput>
                    </div>
                    <Input
                      aria-label="Número do registro profissional"
                      aria-invalid={Boolean(errors.professionalRegistration)}
                      placeholder="012345-G"
                      className={cn(inputClassName, "font-mono md:col-span-6")}
                      {...register("professionalRegistration")}
                    />
                    <div className="md:col-span-3">
                      <SelectInput
                        aria-label="Estado emissor"
                        aria-invalid={Boolean(errors.professionalRegistration)}
                        className={selectClassName}
                        {...register("councilState")}
                      >
                        <option value="">UF</option>
                        {stateOptions.map((state) => (
                          <option key={state} value={state}>{state}</option>
                        ))}
                      </SelectInput>
                    </div>
                  </div>
                  <FieldError errors={[errors.professionalRegistration]} />
                </Field>
              </div>
            </DashboardFormSection>

            <DashboardFormSection icon={Clock3} title="Jornada e Disponibilidade">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field data-invalid={Boolean(errors.shift)}>
                  <FieldLabel htmlFor="instructor-shift">Turno Principal</FieldLabel>
                  <SelectInput
                    id="instructor-shift"
                    className={selectClassName}
                    aria-invalid={Boolean(errors.shift)}
                    {...register("shift")}
                  >
                    <option value="morning">Manhã</option>
                    <option value="afternoon">Tarde</option>
                    <option value="night">Noite</option>
                    <option value="full-time">Integral</option>
                  </SelectInput>
                  <FieldError errors={[errors.shift]} />
                </Field>
                <Field data-invalid={Boolean(errors.weeklyHours)}>
                  <FieldLabel htmlFor="instructor-weekly-hours">Horas Semanais</FieldLabel>
                  <div className="relative">
                    <Input
                      id="instructor-weekly-hours"
                      type="number"
                      min={1}
                      max={168}
                      className={cn(inputClassName, "pr-24 font-mono")}
                      aria-invalid={Boolean(errors.weeklyHours)}
                      {...register("weeklyHours", { valueAsNumber: true })}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-on-surface-variant">
                      h/semana
                    </span>
                  </div>
                  <FieldError errors={[errors.weeklyHours]} />
                </Field>
              </div>

              <Controller
                name="weekendAvailable"
                control={control}
                render={({ field }) => (
                  <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-lg border border-outline-variant bg-surface-container-lowest p-4">
                    <Checkbox
                      checked={field.value}
                      className="mt-0.5"
                      onBlur={field.onBlur}
                      onCheckedChange={field.onChange}
                    />
                    <span>
                      <span className="block text-sm font-medium text-on-surface">
                        Disponível aos fins de semana
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-on-surface-variant">
                        Marque quando também puder atender aos sábados ou domingos.
                      </span>
                    </span>
                  </label>
                )}
              />
            </DashboardFormSection>
          </div>

          <aside className="space-y-6">
            <DashboardFormSection icon={Camera} title="Foto de Perfil" className="text-center">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(event) => handlePhoto(event.target.files?.[0])}
              />
              <button
                type="button"
                className="group relative mx-auto flex size-32 overflow-hidden rounded-full border-2 border-dashed border-outline-variant bg-surface-container-lowest outline-none transition-colors hover:border-primary-container focus-visible:border-primary-container focus-visible:ring-2 focus-visible:ring-primary-container/30"
                aria-label={photo ? "Alterar foto do professor" : "Selecionar foto do professor"}
                onClick={() => photoInputRef.current?.click()}
              >
                {photo ? (
                  <>
                    <Image
                      src={photo.dataUrl}
                      alt="Pré-visualização da foto do professor"
                      fill
                      unoptimized
                      sizes="128px"
                      className="object-cover"
                    />
                    <span className="absolute inset-0 flex items-center justify-center bg-black/60 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
                      Alterar
                    </span>
                  </>
                ) : (
                  <span className="m-auto flex flex-col items-center gap-1 text-on-surface-variant transition-colors group-hover:text-primary-container">
                    <UserRound aria-hidden="true" className="size-8" />
                    <span className="text-xs font-medium">Inserir foto</span>
                  </span>
                )}
              </button>
              <p className="mt-4 text-sm font-medium text-on-surface">Retrato do Professor</p>
              <p className="mt-1 text-xs text-on-surface-variant">JPG, PNG ou WebP. Máximo de 5 MB.</p>
              <div className="mt-4 flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1 border-outline-variant bg-transparent text-on-surface hover:bg-surface-container-high"
                  onClick={() => photoInputRef.current?.click()}
                >
                  <CloudUpload aria-hidden="true" />
                  {photo ? "Alterar" : "Selecionar"}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  aria-label="Remover foto"
                  disabled={!photo}
                  className="border-outline-variant bg-transparent text-on-surface-variant hover:bg-error/10 hover:text-error"
                  onClick={removePhoto}
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              </div>
            </DashboardFormSection>

            <DashboardFormSection
              icon={FolderOpen}
              title="Documentos Complementares"
              description="Imagens de registro, diplomas e certificados."
            >
              <InstructorDocumentPicker documents={documents} onChange={setDocuments} />
            </DashboardFormSection>
          </aside>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t border-border pt-6 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="outline"
            className="h-10 border-outline-variant bg-transparent px-6 text-on-surface hover:bg-surface-container-high"
            onClick={requestCancel}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting || invitationMutation.isPending}
            className="h-10 bg-primary-container px-6 font-semibold text-black hover:bg-primary-container/90"
          >
            {isSubmitting ? (
              <Loader2 aria-hidden="true" className="animate-spin" />
            ) : (
              <Save aria-hidden="true" />
            )}
            {isSubmitting ? "Salvando professor..." : "Cadastrar Professor"}
          </Button>
        </div>
      </form>

      <Dialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Descartar alterações?</DialogTitle>
            <DialogDescription>
              As informações preenchidas para este professor serão perdidas.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose
              render={
                <Button type="button" variant="outline" className="border-outline-variant" />
              }
            >
              Continuar preenchendo
            </DialogClose>
            <Button
              type="button"
              variant="destructive"
              onClick={() => router.push("/dashboard/trainers")}
            >
              Descartar e sair
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
