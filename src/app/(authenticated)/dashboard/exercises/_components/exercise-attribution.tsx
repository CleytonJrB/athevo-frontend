import type { ReactNode } from "react"
import { ExternalLink } from "lucide-react"
import { safeExerciseLink } from "@/lib/exercises/exercise-media"
import type { ExerciseAttribution } from "@/types/exercise"

function CreditLink({ url, children }: { url: string | null; children: ReactNode }) {
  const href = safeExerciseLink(url)
  return href ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary-container hover:underline">{children}<ExternalLink aria-hidden="true" className="size-3 shrink-0" /></a> : <span>{children}</span>
}

export function ExerciseAttributionView({ attribution, compact = false }: { attribution: ExerciseAttribution; compact?: boolean }) {
  return <div className="min-w-0 space-y-1.5 break-words text-xs text-on-surface-variant">
    <p className="font-medium text-on-surface">{attribution.title || "Conteúdo sem título informado"}</p>
    <p>Autor: {attribution.author || "não informado pela fonte"}</p>
    <div className="flex flex-wrap gap-x-3 gap-y-1">
      <CreditLink url={attribution.objectUrl}>Origem</CreditLink>
      <CreditLink url={attribution.licenseUrl}>{attribution.license}</CreditLink>
    </div>
    {attribution.isModified && <p>Alterado pela Athevo: {attribution.modificationNotice || "Modificação indicada pela fonte."}</p>}
    <details className="pt-1" open={!compact || undefined}>
      <summary className="cursor-pointer text-primary-container">Mais créditos e origem</summary>
      <div className="space-y-1.5 pt-2">
        {attribution.attribution && <p className="whitespace-pre-line">{attribution.attribution}</p>}
        {attribution.authorUrl && <p><CreditLink url={attribution.authorUrl}>Perfil do autor</CreditLink></p>}
        {attribution.derivativeSourceUrl && <p><CreditLink url={attribution.derivativeSourceUrl}>Fonte da adaptação</CreditLink></p>}
      </div>
    </details>
  </div>
}
