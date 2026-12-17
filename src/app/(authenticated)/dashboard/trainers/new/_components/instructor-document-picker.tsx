"use client"

import { useRef, useState } from "react"
import { CloudUpload, Trash2 } from "lucide-react"

import { SelectInput } from "@/components/layout/select-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { todayLocalDate, trainerDocumentCategories, validateTrainerDocument } from "@/lib/trainer-document-options"
import { appToast } from "@/lib/toast"
import type { InstructorDocumentCategory } from "@/types/trainer"

export interface PendingInstructorDocument {
  id: string
  file: File
  category: InstructorDocumentCategory
  expiresOn?: string
}

interface InstructorDocumentPickerProps {
  documents: PendingInstructorDocument[]
  onChange: (documents: PendingInstructorDocument[]) => void
}

export function InstructorDocumentPicker({ documents, onChange }: InstructorDocumentPickerProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [category, setCategory] = useState<InstructorDocumentCategory>("professional-registration")
  const [expiresOn, setExpiresOn] = useState("")

  function addFile(file?: File) {
    if (!file) return
    try {
      validateTrainerDocument(file)
      if (expiresOn && expiresOn < todayLocalDate()) {
        throw new Error("A validade não pode estar no passado.")
      }
      onChange([...documents, { id: crypto.randomUUID(), file, category, expiresOn: expiresOn || undefined }])
      setExpiresOn("")
    } catch (error) {
      appToast.error(error, { title: "Documento inválido" })
    } finally {
      if (inputRef.current) inputRef.current.value = ""
    }
  }

  return (
    <div className="space-y-4">
      <div className="space-y-3">
        <label className="block text-xs font-medium text-on-surface-variant" htmlFor="instructor-document-category">Categoria</label>
        <SelectInput id="instructor-document-category" value={category}
          className="h-10 w-full border-outline-variant bg-surface-container text-on-surface"
          onChange={(event) => setCategory(event.target.value as InstructorDocumentCategory)}>
          {trainerDocumentCategories.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
        </SelectInput>
        <label className="block text-xs font-medium text-on-surface-variant" htmlFor="instructor-document-expiry">Validade (opcional)</label>
        <Input id="instructor-document-expiry" type="date" value={expiresOn}
          min={todayLocalDate()}
          className="h-10 border-outline-variant bg-surface-container text-on-surface"
          onChange={(event) => setExpiresOn(event.target.value)} />
      </div>
      <input ref={inputRef} type="file" accept="image/jpeg,image/png" className="sr-only"
        onChange={(event) => addFile(event.target.files?.[0])} />
      <Button type="button" variant="outline" className="w-full border-outline-variant bg-transparent"
        onClick={() => inputRef.current?.click()}>
        <CloudUpload aria-hidden="true" /> Selecionar imagem
      </Button>
      <p className="text-xs text-on-surface-variant">JPG ou PNG, até 10 MB. O envio ocorre após o cadastro.</p>
      {documents.length > 0 && <ul className="divide-y divide-border border-t border-border">
        {documents.map((item) => <li key={item.id} className="flex min-w-0 items-center gap-2 py-2">
          <span className="min-w-0 flex-1 truncate text-xs text-on-surface" title={item.file.name}>
            {trainerDocumentCategories.find((option) => option.value === item.category)?.label}: {item.file.name}
          </span>
          <Button type="button" size="icon" variant="ghost" aria-label={`Remover ${item.file.name}`}
            className="size-8 shrink-0 text-on-surface-variant hover:bg-error/10 hover:text-error"
            onClick={() => onChange(documents.filter((document) => document.id !== item.id))}>
            <Trash2 aria-hidden="true" className="size-4" />
          </Button>
        </li>)}
      </ul>}
    </div>
  )
}
