"use client"

import { useRef, useState } from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { CloudUpload, ExternalLink, FolderOpen, Loader2, Trash2 } from "lucide-react"

import { SelectInput } from "@/components/layout/select-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { todayLocalDate, trainerDocumentCategories, validateTrainerDocument } from "@/lib/trainer-document-options"
import { appToast } from "@/lib/toast"
import { deleteTrainerDocument, listTrainerDocuments, uploadTrainerDocument } from "@/services/trainers-service"
import type { InstructorDocumentCategory, InstructorDocumentItem } from "@/types/trainer"

export function TrainerDocuments({ tenantUserId }: { tenantUserId: string }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const [category, setCategory] = useState<InstructorDocumentCategory>("professional-registration")
  const [expiresOn, setExpiresOn] = useState("")
  const documentsQuery = useQuery({
    queryKey: ["trainers", tenantUserId, "documents"],
    queryFn: ({ signal }) => listTrainerDocuments(tenantUserId, signal),
    meta: { errorTitle: "Não foi possível carregar os documentos" },
  })
  const uploadMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: (file: File) => uploadTrainerDocument(tenantUserId, file, category, expiresOn || undefined),
    onSuccess: async () => {
      setExpiresOn("")
      await queryClient.invalidateQueries({ queryKey: ["trainers", tenantUserId, "documents"] })
      appToast.success("Documento enviado")
    },
    onError: (error) => appToast.error(error, { title: "Erro ao enviar documento" }),
  })
  const removeMutation = useMutation({
    meta: { skipGlobalErrorToast: true },
    mutationFn: (documentId: string) => deleteTrainerDocument(tenantUserId, documentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["trainers", tenantUserId, "documents"] })
      appToast.success("Documento removido")
    },
    onError: (error) => appToast.error(error, { title: "Erro ao remover documento" }),
  })

  function selectFile(file?: File) {
    if (!file) return
    try {
      validateTrainerDocument(file)
      if (expiresOn && expiresOn < todayLocalDate()) throw new Error("A validade não pode estar no passado.")
      uploadMutation.mutate(file)
    } catch (error) {
      appToast.error(error, { title: "Documento inválido" })
    } finally {
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <section className="mt-5 border-t border-border pt-5">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
        <FolderOpen aria-hidden="true" className="size-4 text-primary-container" /> Documentos complementares
      </h3>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="trainer-document-category" className="mb-1 block text-xs text-on-surface-variant">Categoria</label>
          <SelectInput id="trainer-document-category" value={category} onChange={(event) => setCategory(event.target.value as InstructorDocumentCategory)}
            className="h-9 w-full border-outline-variant bg-surface-container text-on-surface">
            {trainerDocumentCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
          </SelectInput>
        </div>
        <div>
          <label htmlFor="trainer-document-expiry" className="mb-1 block text-xs text-on-surface-variant">Validade (opcional)</label>
          <Input id="trainer-document-expiry" type="date" value={expiresOn} min={todayLocalDate()} onChange={(event) => setExpiresOn(event.target.value)}
            className="h-9 border-outline-variant bg-surface-container text-on-surface" />
        </div>
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png" className="sr-only"
        onChange={(event) => selectFile(event.target.files?.[0])} />
      <Button type="button" size="sm" variant="outline" disabled={uploadMutation.isPending}
        className="mt-3 h-9 border-outline-variant bg-transparent"
        onClick={() => inputRef.current?.click()}>
        {uploadMutation.isPending ? <Loader2 aria-hidden="true" className="animate-spin" /> : <CloudUpload aria-hidden="true" />}
        {uploadMutation.isPending ? "Enviando..." : "Enviar imagem"}
      </Button>
      <p className="mt-1 text-xs text-on-surface-variant">JPG ou PNG, até 10 MB.</p>

      {documentsQuery.isPending ? <p className="mt-4 text-xs text-on-surface-variant">Carregando documentos...</p>
        : documentsQuery.isError ? <Button type="button" size="sm" variant="ghost" className="mt-4" onClick={() => documentsQuery.refetch()}>Tentar novamente</Button>
        : documentsQuery.data?.length ? <ul className="mt-4 divide-y divide-border border-t border-border">
          {documentsQuery.data.map((document) => <li key={document.id} className="flex min-w-0 items-center gap-2 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm text-on-surface">{trainerDocumentCategories.find((item) => item.value === document.category)?.label ?? document.category}</p>
              <p className="text-xs text-on-surface-variant">{documentStatusLabel(document.status)}{document.expiresOn ? ` · Validade ${new Date(`${document.expiresOn}T12:00:00`).toLocaleDateString("pt-BR")}` : ""}</p>
            </div>
            {document.status === "ready" || document.status === "expired" ? <a
              href={`/api/trainers/${tenantUserId}/documents/${document.id}/content`}
              target="_blank" rel="noopener noreferrer" title="Abrir documento" aria-label="Abrir documento"
              className="inline-flex size-8 items-center justify-center rounded-md text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface">
              <ExternalLink aria-hidden="true" className="size-4" />
            </a> : null}
            <Button type="button" size="icon" variant="ghost" disabled={removeMutation.isPending} title="Remover documento"
              aria-label="Remover documento" className="size-8 text-on-surface-variant hover:bg-error/10 hover:text-error"
              onClick={() => { if (window.confirm("Remover este documento?")) removeMutation.mutate(document.id) }}>
              <Trash2 aria-hidden="true" className="size-4" />
            </Button>
          </li>)}
        </ul> : <p className="mt-4 text-xs text-on-surface-variant">Nenhum documento enviado.</p>}
    </section>
  )
}

function documentStatusLabel(status: InstructorDocumentItem["status"]) {
  return { pending: "Pendente", ready: "Disponível", rejected: "Rejeitado", expired: "Vencido" }[status]
}
