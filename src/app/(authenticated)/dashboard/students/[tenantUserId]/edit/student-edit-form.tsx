"use client"

import { useRef, useState } from "react"
import { isAxiosError } from "axios"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useForm, useWatch, type FieldErrors, type FieldPath, type RegisterOptions } from "react-hook-form"
import Link from "next/link"
import { AlertTriangle, ArrowLeft, Camera, CircleCheck, CreditCard, Dumbbell, Loader2, LockKeyhole, MapPin, Save, UserRound } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { formatBrazilianPhone } from "@/lib/format-brazilian-phone"
import { formatCurrency } from "@/lib/currency"
import { appToast } from "@/lib/toast"
import { getAddressByPostalCode } from "@/services/postal-code-service"
import { getStudentEdit, setStudentPrimaryTrainer, updateStudentProfile, uploadStudentPhoto } from "@/services/students-service"
import type { StudentEdit } from "@/types/student"
import { StudentAvatar } from "../../_components/student-avatar"
import { StudentTrainerSelect } from "../../new/_components/student-trainer-select"

type ProfileFields = {
  phone: string
  birthDate: string
  zipCode: string
  state: string
  city: string
  district: string
  street: string
  number: string
  complement: string
}

const inputClass = "h-10 border-outline-variant bg-surface-container text-on-surface"
const states = new Set("AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO".split(" "))
const dateLabel = (value: string) => {
  const parts = value.slice(0, 10).split("-")
  return parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : value
}
const statusLabel: Record<string, string> = {
  pending: "Pendente", active: "Ativa", paused: "Pausada",
  cancelled: "Cancelada", expired: "Expirada", delinquent: "Inadimplente",
}
const zipMask = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8)
  return digits.length > 5 ? `${digits.slice(0, 5)}-${digits.slice(5)}` : digits
}
const profileSnapshot = (fields: ProfileFields) => JSON.stringify({
  phone: fields.phone.replace(/\D/g, ""), birthDate: fields.birthDate,
  zipCode: fields.zipCode.replace(/\D/g, ""), state: fields.state.trim().toUpperCase(),
  city: fields.city.trim(), district: fields.district.trim(), street: fields.street.trim(),
  number: fields.number.trim(), complement: fields.complement.trim(),
})
const fieldsFromEdit = (student: StudentEdit): ProfileFields => ({
  phone: student.personal.phone ?? "", birthDate: student.personal.birthDate?.slice(0, 10) ?? "",
  zipCode: student.address.zipCode ?? "", state: student.address.state ?? "",
  city: student.address.city ?? "", district: student.address.district ?? "",
  street: student.address.street ?? "", number: student.address.number ?? "",
  complement: student.address.complement ?? "",
})

export function StudentEditForm({ initial, tenantId }: { initial: StudentEdit; tenantId: string }) {
  const queryClient = useQueryClient()
  const photoRef = useRef<HTMLInputElement>(null)
  const baseline = useRef(profileSnapshot(fieldsFromEdit(initial)))
  const [version, setVersion] = useState<string | null>(initial.profileVersion)
  const [conflict, setConflict] = useState(false)
  const [refreshingVersion, setRefreshingVersion] = useState(false)
  const [latestProfile, setLatestProfile] = useState<StudentEdit | null>(null)
  const [hasPhoto, setHasPhoto] = useState(initial.hasPhoto)
  const [trainer, setTrainer] = useState(initial.primaryTrainer?.tenantUserId ?? "")
  const [savedTrainer, setSavedTrainer] = useState(initial.primaryTrainer?.tenantUserId ?? "")
  const [savedTrainerName, setSavedTrainerName] = useState(initial.primaryTrainer?.name ?? "")
  const [profileSaved, setProfileSaved] = useState(false)
  const [photoSaved, setPhotoSaved] = useState(false)
  const [trainerSaved, setTrainerSaved] = useState(false)
  const { control, register, handleSubmit, getValues, setValue, setError, formState: { errors } } = useForm<ProfileFields>({
    defaultValues: {
      phone: formatBrazilianPhone(initial.personal.phone ?? ""),
      birthDate: initial.personal.birthDate?.slice(0, 10) ?? "",
      zipCode: zipMask(initial.address.zipCode ?? ""),
      state: initial.address.state ?? "",
      city: initial.address.city ?? "",
      district: initial.address.district ?? "",
      street: initial.address.street ?? "",
      number: initial.address.number ?? "",
      complement: initial.address.complement ?? "",
    },
    mode: "onTouched",
  })
  const currentFields = useWatch({ control })
  const studentId = initial.tenantUserId
  const studentName = [initial.personal.firstName, initial.personal.lastName].filter(Boolean).join(" ")
  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["students", tenantId] })

  async function refreshVersion(expected = baseline.current) {
    setRefreshingVersion(true)
    try {
      const latest = await getStudentEdit(studentId)
      if (profileSnapshot(fieldsFromEdit(latest)) !== expected) {
        setLatestProfile(latest)
        setConflict(true)
        return false
      }
      setVersion(latest.profileVersion)
      baseline.current = expected
      setLatestProfile(null)
      setConflict(false)
      return true
    } catch (error) {
      appToast.error(error, { title: "Não foi possível atualizar a versão do cadastro" })
      return false
    } finally {
      setRefreshingVersion(false)
    }
  }

  const profileMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: (fields: ProfileFields) => updateStudentProfile(studentId, {
      expectedProfileVersion: version!,
      phone: fields.phone.replace(/\D/g, ""),
      birthDate: fields.birthDate,
      zipCode: fields.zipCode.replace(/\D/g, ""),
      state: fields.state.trim().toUpperCase(),
      city: fields.city.trim(),
      district: fields.district.trim(),
      street: fields.street.trim(),
      number: fields.number.trim(),
      complement: fields.complement.trim() || null,
    }),
    onMutate: () => setProfileSaved(false),
    onSuccess: async (_result, fields) => {
      setProfileSaved(true)
      setVersion(null)
      await invalidate()
      const expected = profileSnapshot(fields)
      if (await refreshVersion(expected)) appToast.success("Cadastro atualizado")
      else appToast.warning("Cadastro salvo", "Confira a versão atual antes de salvar novamente.")
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        setLatestProfile(null)
        setConflict(true)
      }
      appToast.error(error, { title: "Não foi possível salvar o cadastro" })
    },
  })
  const trainerMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: () => setStudentPrimaryTrainer(studentId, trainer || null),
    onMutate: () => setTrainerSaved(false),
    onSuccess: async () => {
      setTrainerSaved(true)
      setSavedTrainer(trainer)
      if (!trainer) setSavedTrainerName("")
      await invalidate()
      try {
        const latest = await getStudentEdit(studentId)
        setSavedTrainerName(latest.primaryTrainer?.name ?? "")
      } catch {
        setSavedTrainerName("")
      }
      appToast.success("Professor atualizado")
    },
    onError: (error) => appToast.error(error, { title: "Não foi possível alterar o professor" }),
  })
  const photoMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: (file: File) => uploadStudentPhoto(studentId, file),
    onMutate: () => setPhotoSaved(false),
    onSuccess: async () => {
      setPhotoSaved(true)
      setHasPhoto(true)
      // Photo changes the same profile version used for editing.
      setVersion(null)
      await invalidate()
      if (await refreshVersion()) appToast.success("Foto atualizada")
      else appToast.warning("Foto atualizada", "Atualize a versão antes de salvar o cadastro.")
    },
    onError: (error) => appToast.error(error, { title: "Não foi possível enviar a foto" }),
    onSettled: () => { if (photoRef.current) photoRef.current.value = "" },
  })
  const postalMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: getAddressByPostalCode,
    onSuccess: (address, requested) => {
      if (getValues("zipCode").replace(/\D/g, "") !== requested.replace(/\D/g, "")) return
      for (const field of ["street", "district", "city", "state"] as const) {
        if (address[field]) setValue(field, address[field], { shouldDirty: true, shouldValidate: true })
      }
    },
    onError: (error) => appToast.error(error, { title: "Não foi possível consultar o CEP" }),
  })

  function photoSelected(file?: File) {
    if (!file) return
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      appToast.warning("Foto inválida", "Selecione uma imagem JPG, PNG ou WebP de até 5 MB.")
      if (photoRef.current) photoRef.current.value = ""
      return
    }
    photoMutation.mutate(file)
  }

  const required = (label: string, min: number, max: number): RegisterOptions<ProfileFields> => ({
    required: `Informe ${label}.`, maxLength: { value: max, message: `Use até ${max} caracteres.` },
    validate: (value) => value.trim().length >= min || `Informe ${label}.`,
  })
  function field(name: FieldPath<ProfileFields>, label: string, options: RegisterOptions<ProfileFields> = {}, type = "text") {
    const error = (errors as FieldErrors<ProfileFields>)[name]
    return (
      <div className="min-w-0 space-y-1.5">
        <label htmlFor={name} className="text-sm font-medium">{label}</label>
        <Input id={name} type={type} aria-invalid={Boolean(error)} aria-describedby={error ? `${name}-error` : undefined}
          className={inputClass} {...register(name, options)} />
        {error?.message && <p id={`${name}-error`} className="text-xs text-destructive" role="alert">{error.message}</p>}
      </div>
    )
  }
  const busy = profileMutation.isPending || photoMutation.isPending || refreshingVersion
  const enrollment = initial.enrollment

  return (
    <div className="mx-auto w-full max-w-6xl space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <Link href="/dashboard/students" className="inline-flex items-center gap-2 text-sm text-on-surface-variant hover:text-primary-container"><ArrowLeft className="size-4" /> Voltar para Alunos</Link>
          <h1 className="text-2xl font-bold">Editar aluno</h1>
        </div>
      </div>

      {conflict && <div role="alert" className="space-y-4 border-y border-primary-container/40 bg-primary-container/5 px-4 py-4 sm:px-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-primary-container" />
            <div className="space-y-1"><p className="font-semibold">Conflito de edição detectado</p><p className="text-sm text-on-surface-variant">Este cadastro foi alterado por outra pessoa. Seus dados digitados foram mantidos.</p></div>
          </div>
          {!latestProfile && <Button type="button" variant="outline" disabled={refreshingVersion} onClick={() => {
            setRefreshingVersion(true)
            void getStudentEdit(studentId).then(setLatestProfile).catch((error) => appToast.error(error, { title: "Não foi possível carregar a versão atual" })).finally(() => setRefreshingVersion(false))
          }}>{refreshingVersion && <Loader2 className="animate-spin" />} Comparar versões</Button>}
        </div>
        {latestProfile && <>
          <div className="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
            <Comparison title="Versão atual no servidor" fields={fieldsFromEdit(latestProfile)} />
            <Comparison title="Sua edição atual" fields={currentFields} />
          </div>
          <Button type="button" variant="outline" className="h-auto min-h-8 whitespace-normal py-2" onClick={() => {
            baseline.current = profileSnapshot(fieldsFromEdit(latestProfile))
            setVersion(latestProfile.profileVersion)
            setLatestProfile(null)
            setConflict(false)
          }}>Manter meus dados e usar esta versão</Button>
        </>}
      </div>}

      <section className="flex flex-wrap items-center gap-4 rounded-lg border border-border bg-surface-container/40 p-5 sm:p-6" aria-label="Foto do aluno">
        <StudentAvatar className="size-16" name={studentName} tenantUserId={studentId} hasPhoto={hasPhoto} />
        <div className="min-w-0 flex-1"><p className="text-lg font-semibold">{studentName}</p><p className="break-all text-sm text-on-surface-variant">{initial.personal.email}</p></div>
        <input ref={photoRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label="Selecionar foto" onChange={(event) => photoSelected(event.target.files?.[0])} />
        <Button type="button" variant="outline" disabled={busy} onClick={() => photoRef.current?.click()}>
          {photoMutation.isPending ? <Loader2 className="animate-spin" /> : <Camera />} {hasPhoto ? "Alterar foto" : "Enviar foto"}
        </Button>
        {photoSaved && <p role="status" className="flex w-full items-center gap-2 text-sm text-success"><CircleCheck className="size-4" /> Foto atualizada.</p>}
      </section>

      <form onChange={() => setProfileSaved(false)} onSubmit={handleSubmit((data) => { if (version && !conflict) profileMutation.mutate(data) })} className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface-container/40">
        <section aria-labelledby="personal-heading" className="space-y-4 p-5 sm:p-6">
          <div className="space-y-1"><h2 id="personal-heading" className="flex items-center gap-2 text-lg font-semibold"><UserRound className="size-5 text-primary-container" /> Dados pessoais</h2><p className="text-sm text-on-surface-variant">Identificação e contato do aluno.</p></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <ReadOnly label="Nome e sobrenome" value={studentName} locked />
            <ReadOnly label="E-mail" value={initial.personal.email} locked />
            <ReadOnly label="CPF" value={initial.personal.hasDocument ? initial.personal.documentMasked ?? "***.***.***-**" : "Não informado"} locked />
            {field("phone", "Telefone", { required: "Informe o telefone.", validate: (value) => /^\d{10,11}$/.test(value.replace(/\D/g, "")) || "Informe um telefone válido.", onChange: (event) => { event.target.value = formatBrazilianPhone(event.target.value) } })}
            {field("birthDate", "Data de nascimento", { required: "Informe a data de nascimento.", validate: (value) => {
              const date = new Date(`${value}T00:00:00`)
              const today = new Date(); today.setHours(0, 0, 0, 0)
              const oldest = new Date(today); oldest.setFullYear(oldest.getFullYear() - 120)
              return (!Number.isNaN(date.getTime()) && date <= today && date >= oldest) || "Informe uma data válida."
            } }, "date")}
          </div>
        </section>

        <section aria-labelledby="address-heading" className="space-y-4 p-5 sm:p-6">
          <div className="space-y-1"><h2 id="address-heading" className="flex items-center gap-2 text-lg font-semibold"><MapPin className="size-5 text-primary-container" /> Endereço</h2><p className="text-sm text-on-surface-variant">Dados de endereço do aluno.</p></div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">{field("zipCode", "CEP", { required: "Informe o CEP.", validate: (value) => /^\d{8}$/.test(value.replace(/\D/g, "")) || "Informe um CEP válido.", onChange: (event) => { event.target.value = zipMask(event.target.value) } })}</div>
              <Button type="button" variant="outline" disabled={postalMutation.isPending} onClick={() => {
                const zip = getValues("zipCode").replace(/\D/g, "")
                if (zip.length !== 8) { setError("zipCode", { message: "Informe um CEP válido." }); return }
                postalMutation.mutate(zip)
              }}>{postalMutation.isPending ? <Loader2 className="animate-spin" /> : "Buscar"}</Button>
            </div>
            {field("state", "UF", { required: "Informe a UF.", validate: (value) => states.has(value.trim().toUpperCase()) || "Informe uma UF válida.", maxLength: { value: 2, message: "Use duas letras." }, onChange: (event) => { event.target.value = event.target.value.toUpperCase() } })}
            {field("city", "Cidade", required("a cidade", 2, 120))}
            {field("district", "Bairro", required("o bairro", 2, 120))}
            {field("street", "Rua", required("a rua", 2, 200))}
            {field("number", "Número", required("o número", 1, 30))}
            {field("complement", "Complemento", { maxLength: { value: 150, message: "Use até 150 caracteres." } })}
          </div>
        </section>
        {!version && !conflict && <div role="status" className="flex flex-wrap items-center gap-3 px-5 py-4 text-sm sm:px-6"><span>Atualize a versão para continuar editando.</span><Button type="button" variant="outline" disabled={refreshingVersion} onClick={() => void refreshVersion()}>Atualizar versão</Button></div>}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container/30 p-5 sm:px-6"><div role="status" className="text-sm text-success">{profileSaved && "Cadastro salvo."}</div><Button type="submit" disabled={busy || conflict || !version}>{profileMutation.isPending ? <Loader2 className="animate-spin" /> : <Save />} {profileMutation.isPending ? "Salvando..." : "Salvar cadastro"}</Button></div>
      </form>

      <section aria-labelledby="enrollment-heading" className="space-y-4 rounded-lg border border-border bg-surface-container/40 p-5 sm:p-6">
        <div className="space-y-1"><h2 id="enrollment-heading" className="flex items-center gap-2 text-lg font-semibold"><CreditCard className="size-5 text-primary-container" /> Matrícula</h2><p className="text-sm text-on-surface-variant">Informações do plano atual.</p></div>
        {enrollment ? <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <EnrollmentValue label="Plano" value={enrollment.planName ?? "Não informado"} />
          <EnrollmentValue label="Valor contratado" value={formatCurrency(enrollment.agreedAmount, enrollment.currency)} />
          <EnrollmentValue label="Situação" value={statusLabel[enrollment.status] ?? enrollment.status} status={enrollment.status} />
          <EnrollmentValue label="Início" value={dateLabel(enrollment.startDate)} />
          <EnrollmentValue label="Vencimento" value={`Dia ${enrollment.dueDay}`} />
          <EnrollmentValue label="Renovação automática" value={enrollment.autoRenew ? "Sim" : "Não"} />
        </dl> : <p className="text-sm text-on-surface-variant">Nenhuma matrícula atual.</p>}
      </section>

      <section aria-labelledby="trainer-heading" className="space-y-4 rounded-lg border border-border bg-surface-container/40 p-5 sm:p-6">
        <div className="space-y-1"><h2 id="trainer-heading" className="flex items-center gap-2 text-lg font-semibold"><Dumbbell className="size-5 text-primary-container" /> Professor principal</h2><p className="text-sm text-on-surface-variant">Acompanhamento técnico do aluno.</p></div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="w-full max-w-lg space-y-1.5"><label htmlFor="trainer" className="text-sm font-medium">Professor vinculado</label>
            <StudentTrainerSelect id="trainer" tenantId={tenantId} enabled={!trainerMutation.isPending} invalid={false} value={trainer} onChange={(value) => { setTrainerSaved(false); setTrainer(value) }}
              selectedOption={savedTrainer && savedTrainerName ? { value: savedTrainer, label: savedTrainerName } : undefined} />
          </div>
          <Button type="button" disabled={trainerMutation.isPending || trainer === savedTrainer} onClick={() => trainerMutation.mutate()}>
            {trainerMutation.isPending ? <Loader2 className="animate-spin" /> : <Save />} Salvar professor
          </Button>
        </div>
        {trainerSaved && <p role="status" className="flex items-center gap-2 text-sm text-success"><CircleCheck className="size-4" /> Professor atualizado.</p>}
      </section>
    </div>
  )
}

function ReadOnly({ label, value, locked = false }: { label: string; value: string; locked?: boolean }) {
  return <div className="min-w-0 space-y-1.5"><p className="text-sm font-medium text-on-surface-variant">{label}</p><p className="flex min-h-10 items-center justify-between gap-3 rounded-md border border-border bg-surface-container/50 px-3 py-2 text-sm"><span className="min-w-0 break-words">{value || "Não informado"}</span>{locked && <LockKeyhole className="size-4 shrink-0 text-on-surface-variant" aria-label="Somente leitura" />}</p></div>
}

function EnrollmentValue({ label, value, status }: { label: string; value: string; status?: string }) {
  const statusClass = status === "active"
    ? "border-success/20 bg-success/10 text-success"
    : "border-border bg-surface-container text-on-surface-variant"
  return <div className="min-w-0 space-y-1"><dt className="text-sm text-on-surface-variant">{label}</dt><dd className={status ? `inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusClass}` : "break-words text-sm font-medium"}>{value}</dd></div>
}

function Comparison({ title, fields }: { title: string; fields: Partial<ProfileFields> }) {
  const address = [fields.street, fields.number, fields.complement, fields.district, fields.city, fields.state].filter(Boolean).join(", ")
  return <div className="min-w-0 space-y-2 border-l-2 border-border pl-3 text-sm"><p className="font-medium text-primary-container">{title}</p><p className="break-words text-on-surface-variant">Telefone: {fields.phone || "—"}</p><p className="break-words text-on-surface-variant">Nascimento: {fields.birthDate ? dateLabel(fields.birthDate) : "—"}</p><p className="break-words text-on-surface-variant">CEP: {fields.zipCode || "—"}</p><p className="break-words text-on-surface-variant">Endereço: {address || "—"}</p></div>
}
