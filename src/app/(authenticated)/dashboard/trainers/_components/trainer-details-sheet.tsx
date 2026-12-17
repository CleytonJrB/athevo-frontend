"use client"

import { useEffect } from "react"
import { yupResolver } from "@hookform/resolvers/yup"
import { useMutation, useQuery } from "@tanstack/react-query"
import { BadgeCheck, BriefcaseBusiness, Clock3, Loader2, Mail, Phone } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import * as yup from "yup"

import { SelectInput } from "@/components/layout/select-input"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Skeleton } from "@/components/ui/skeleton"
import { formatBrazilianPhone } from "@/lib/format-brazilian-phone"
import { appToast } from "@/lib/toast"
import { canManageTrainers } from "@/lib/tenant-role"
import { cn } from "@/lib/utils"
import { useSession } from "next-auth/react"
import { getTrainerDetails, updateTrainer } from "@/services/trainers-service"

import { specialtyOptions, stateOptions, technicalProfiles } from "../new/_data/instructor-form"
import { TrainerDocuments } from "./trainer-documents"

type SheetMode = "edit" | "view"

interface TrainerDetailsSheetProps {
  mode: SheetMode
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
  open: boolean
  tenantUserId: string | null
}

interface TrainerEditFormData {
  councilState: string
  councilType: string
  department: string
  jobTitle: string
  phone: string
  primaryShift: string
  professionalRegistration: string
  specialties: string[]
  technicalProfile: string
  weekendAvailable: boolean
  weeklyHours: number
}

const editSchema: yup.ObjectSchema<TrainerEditFormData> = yup.object({
  councilState: yup.string().defined(),
  councilType: yup.string().defined(),
  department: yup.string().required("Selecione o departamento"),
  jobTitle: yup.string().trim().max(120).defined(),
  phone: yup.string().test("phone", "Informe um telefone válido com DDD", (value) => {
    const digits = value?.replace(/\D/g, "") ?? ""
    return !digits || /^\d{10,11}$/.test(digits)
  }).defined(),
  primaryShift: yup.string().required("Selecione o turno"),
  professionalRegistration: yup.string().trim().max(40).defined(),
  specialties: yup.array().of(yup.string().required()).max(9).defined(),
  technicalProfile: yup.string().required("Selecione o perfil técnico"),
  weekendAvailable: yup.boolean().defined(),
  weeklyHours: yup.number().integer().min(1).max(168).required(),
}).test("professional-registration", function (value) {
  const fields = [value.councilType, value.professionalRegistration, value.councilState]
  const filled = fields.filter((item) => item.trim()).length
  if (filled === 0 || filled === fields.length) return true
  return this.createError({
    message: "Informe conselho, número e UF ou deixe os três campos vazios",
    path: "professionalRegistration",
  })
})

const departments = [
  ["strength-conditioning", "Musculação e Condicionamento"],
  ["group-classes", "Coletivas e Dança"],
  ["martial-arts", "Lutas e Artes Marciais"],
  ["assessment-rehab", "Avaliação e Fisioterapia"],
  ["aquatics", "Natação e Aquáticos"],
] as const

const shifts = [
  ["morning", "Manhã"],
  ["afternoon", "Tarde"],
  ["night", "Noite"],
  ["full-time", "Integral"],
] as const

const inputClassName = "h-9 border-outline-variant bg-surface-container text-on-surface shadow-none"

export function TrainerDetailsSheet({
  mode,
  onOpenChange,
  onSaved,
  open,
  tenantUserId,
}: TrainerDetailsSheetProps) {
  const { data: session } = useSession()
  const detailsQuery = useQuery({
    queryKey: ["trainers", tenantUserId, "details"],
    queryFn: ({ signal }) => getTrainerDetails(tenantUserId!, signal),
    enabled: open && Boolean(tenantUserId),
    meta: { errorTitle: "Não foi possível carregar o professor" },
  })
  const trainer = detailsQuery.data
  const {
    control,
    handleSubmit,
    register,
    reset,
    formState: { errors },
  } = useForm<TrainerEditFormData>({
    resolver: yupResolver(editSchema),
    defaultValues: {
      councilState: "",
      councilType: "",
      department: "strength-conditioning",
      jobTitle: "",
      phone: "",
      primaryShift: "full-time",
      professionalRegistration: "",
      specialties: [],
      technicalProfile: "strength",
      weekendAvailable: false,
      weeklyHours: 40,
    },
  })

  useEffect(() => {
    if (!trainer) return
    reset({
      councilState: trainer.councilState ?? "",
      councilType: trainer.councilType ?? "",
      department: trainer.department ?? "strength-conditioning",
      jobTitle: trainer.jobTitle ?? "",
      phone: trainer.phone ?? "",
      primaryShift: trainer.shift ?? "full-time",
      professionalRegistration: trainer.registrationNumber ?? "",
      specialties: trainer.specialties,
      technicalProfile: trainer.technicalProfile ?? "strength",
      weekendAvailable: trainer.weekendAvailable ?? false,
      weeklyHours: trainer.weeklyHours ?? 40,
    })
  }, [reset, trainer])

  const updateMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: (data: TrainerEditFormData) => updateTrainer(tenantUserId!, {
      ...data,
      councilState: data.councilState || undefined,
      councilType: data.councilType || undefined,
      jobTitle: data.jobTitle.trim() || undefined,
      phone: data.phone.replace(/\D/g, "") || undefined,
      professionalRegistration: data.professionalRegistration.trim() || undefined,
    }),
    onSuccess: async () => {
      await detailsQuery.refetch()
      await onSaved()
      appToast.success("Professor atualizado")
      onOpenChange(false)
    },
    onError: (error) => appToast.error(error, { title: "Erro ao atualizar professor" }),
  })

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full border-border bg-surface sm:max-w-lg">
        <SheetHeader className="border-b border-border px-5 py-4">
          <SheetTitle>{mode === "edit" ? "Editar professor" : "Detalhes do professor"}</SheetTitle>
          <SheetDescription>
            {mode === "edit"
              ? "Atualize somente os dados profissionais desta academia."
              : "Perfil profissional vinculado à academia atual."}
          </SheetDescription>
        </SheetHeader>

        {detailsQuery.isPending ? (
          <div className="space-y-4 px-5 py-4">
            {Array.from({ length: 6 }, (_, index) => <Skeleton key={index} className="h-11" />)}
          </div>
        ) : detailsQuery.isError ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
            <p className="font-medium text-on-surface">Não foi possível carregar os detalhes</p>
            <Button type="button" size="sm" variant="outline" className="mt-4" onClick={() => detailsQuery.refetch()}>
              Tentar novamente
            </Button>
          </div>
        ) : trainer && mode === "view" ? (
          <div className="overflow-y-auto px-5 py-4">
            <div className="border-b border-border pb-4">
              <p className="text-lg font-semibold text-on-surface">{trainer.name}</p>
              <p className="mt-1 text-sm text-on-surface-variant">
                {trainer.status === "pending-invitation"
                  ? "Convite pendente"
                  : trainer.active ? "Professor ativo" : "Professor inativo"}
              </p>
            </div>
            <dl className="divide-y divide-border">
              <DetailRow icon={Mail} label="E-mail" value={trainer.email} />
              <DetailRow icon={Phone} label="Telefone" value={trainer.phone ?? "Não informado"} />
              <DetailRow icon={BriefcaseBusiness} label="Cargo" value={trainer.jobTitle ?? "Não informado"} />
              <DetailRow icon={BadgeCheck} label="Registro" value={trainer.registrationNumber ?? "Não informado"} />
              <DetailRow icon={Clock3} label="Turno principal" value={shifts.find(([value]) => value === trainer.shift)?.[1] ?? "Não informado"} />
              <DetailRow icon={Clock3} label="Carga semanal total" value={trainer.weeklyHours === null ? "Não informada" : `${trainer.weeklyHours} h/semana`} />
              <DetailRow icon={Clock3} label="Fins de semana" value={trainer.weekendAvailable === null ? "Não informado" : trainer.weekendAvailable ? "Disponível" : "Indisponível"} />
            </dl>
            <div className="border-t border-border pt-4">
              <p className="text-xs font-medium text-on-surface-variant">Especialidades</p>
              <p className="mt-1 text-sm text-on-surface">
                {trainer.specialties.map((code) => specialtyOptions.find((item) => item.value === code)?.label ?? code).join(", ") || "Não informadas"}
              </p>
            </div>
            {canManageTrainers(session?.user.role) && (trainer.technicalProfile === null ? (
              <div className="mt-5 border-t border-border pt-5 text-sm text-on-surface-variant">
                Este professor não tem perfil profissional cadastrado nesta academia. O envio de documentos depende desse cadastro.
              </div>
            ) : <TrainerDocuments tenantUserId={trainer.tenantUserId} />)}
          </div>
        ) : trainer && trainer.technicalProfile === null ? (
          <div className="px-5 py-6 text-sm text-on-surface-variant">
            Este professor não tem perfil profissional cadastrado nesta academia. A edição dos dados profissionais não está disponível para este cadastro.
          </div>
        ) : trainer ? (
          <form id="trainer-edit-form" className="flex-1 space-y-4 overflow-y-auto px-5 py-4" onSubmit={handleSubmit((data) => updateMutation.mutate(data))}>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="trainer-edit-phone">Telefone</FieldLabel>
                <Controller
                  name="phone"
                  control={control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="trainer-edit-phone"
                      type="tel"
                      autoComplete="tel"
                      placeholder="(85) 99999-9999"
                      className={inputClassName}
                      aria-invalid={Boolean(errors.phone)}
                      value={formatBrazilianPhone(field.value)}
                      onChange={(event) => field.onChange(event.target.value.replace(/\D/g, "").slice(0, 11))}
                    />
                  )}
                />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="trainer-edit-title">Cargo</FieldLabel>
                <Input id="trainer-edit-title" className={inputClassName} {...register("jobTitle")} />
              </Field>
              <Field>
                <FieldLabel htmlFor="trainer-edit-profile">Perfil técnico</FieldLabel>
                <SelectInput id="trainer-edit-profile" className={inputClassName} {...register("technicalProfile")}>
                  {technicalProfiles.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                </SelectInput>
              </Field>
              <Field>
                <FieldLabel htmlFor="trainer-edit-department">Departamento</FieldLabel>
                <SelectInput id="trainer-edit-department" className={inputClassName} {...register("department")}>
                  {departments.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </SelectInput>
              </Field>
            </div>

            <Field>
              <FieldLabel>Especialidades</FieldLabel>
              <Controller name="specialties" control={control} render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {specialtyOptions.map((item) => {
                    const selected = field.value.includes(item.value)
                    return (
                      <Button key={item.value} type="button" size="sm" variant="outline" aria-pressed={selected}
                        className={cn("h-8 px-2.5 text-xs", selected && "border-primary-container bg-primary-container/10 text-primary-container")}
                        onClick={() => field.onChange(selected ? field.value.filter((value) => value !== item.value) : [...field.value, item.value])}>
                        {item.label}
                      </Button>
                    )
                  })}
                </div>
              )} />
            </Field>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="trainer-edit-council">Conselho</FieldLabel>
                <SelectInput id="trainer-edit-council" className={inputClassName} {...register("councilType")}>
                  <option value="">Sem registro</option><option value="cref">CREF</option><option value="confef">CONFEF</option><option value="other">Outro</option>
                </SelectInput>
              </Field>
              <Field>
                <FieldLabel htmlFor="trainer-edit-registration">Número</FieldLabel>
                <Input id="trainer-edit-registration" className={inputClassName} {...register("professionalRegistration")} />
                <FieldError errors={[errors.professionalRegistration]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="trainer-edit-state">UF</FieldLabel>
                <SelectInput id="trainer-edit-state" className={inputClassName} {...register("councilState")}>
                  <option value="">UF</option>{stateOptions.map((state) => <option key={state}>{state}</option>)}
                </SelectInput>
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field>
                <FieldLabel htmlFor="trainer-edit-shift">Turno principal</FieldLabel>
                <SelectInput id="trainer-edit-shift" className={inputClassName} {...register("primaryShift")}>
                  {shifts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </SelectInput>
              </Field>
              <Field>
                <FieldLabel htmlFor="trainer-edit-hours">Carga semanal total</FieldLabel>
                <Input id="trainer-edit-hours" type="number" min={1} max={168} className={inputClassName} {...register("weeklyHours", { valueAsNumber: true })} />
                <FieldError errors={[errors.weeklyHours]} />
              </Field>
            </div>

            <p className="text-xs text-on-surface-variant">
              O turno é o predominante; a carga semanal considera todos os horários de trabalho.
            </p>

            <Controller name="weekendAvailable" control={control} render={({ field }) => (
              <label className="flex items-center gap-3 text-sm text-on-surface">
                <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                Disponível aos fins de semana
              </label>
            )} />
          </form>
        ) : null}

        {mode === "edit" && trainer && trainer.technicalProfile !== null && (
          <SheetFooter className="flex-row justify-end border-t border-border px-5 py-3">
            <Button type="button" size="sm" variant="outline" disabled={updateMutation.isPending} onClick={() => onOpenChange(false)}>Cancelar</Button>
            <Button type="submit" size="sm" form="trainer-edit-form" disabled={updateMutation.isPending}>
              {updateMutation.isPending && <Loader2 aria-hidden="true" className="animate-spin" />}
              Salvar alterações
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  )
}

function DetailRow({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="flex gap-3 py-4">
      <Icon aria-hidden="true" className="mt-0.5 size-4 text-primary-container" />
      <div className="min-w-0"><dt className="text-xs text-on-surface-variant">{label}</dt><dd className="mt-1 break-words text-sm text-on-surface">{value}</dd></div>
    </div>
  )
}
