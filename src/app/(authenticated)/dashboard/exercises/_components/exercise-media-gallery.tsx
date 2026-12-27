"use client"

import Image from "next/image"
import { useState } from "react"
import { AlertTriangle, ChevronLeft, ChevronRight, ImageOff, Maximize2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { exerciseMediaLabel, safeExerciseMediaUrl } from "@/lib/exercises/exercise-media"
import type { ExerciseMedia } from "@/types/exercise"
import { ExerciseAttributionView } from "./exercise-attribution"

export function ExerciseMediaDisplay({ media, name, expanded = false }: { media: ExerciseMedia; name: string; expanded?: boolean }) {
  const [failed, setFailed] = useState(false)
  const url = safeExerciseMediaUrl(media.url)
  const poster = safeExerciseMediaUrl(media.thumbnailUrl) ?? undefined
  if (failed || !url || ![1, 2, 3].includes(media.type)) return <div role="status" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-error/40 bg-error/5 px-3 py-2.5 text-xs text-error">
    <p className="flex items-center gap-2"><AlertTriangle className="size-4 shrink-0" aria-hidden="true" />Mídia indisponível.</p>
    {failed && <Button type="button" size="sm" variant="outline" onClick={() => setFailed(false)}><RefreshCw />Tentar novamente</Button>}
  </div>
  return <div className={`relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-md border border-border bg-black ${expanded ? "max-h-[65svh]" : "max-h-64"}`}>
    {media.type === 3 ? <video key={url} aria-label={`Vídeo de ${name}`} controls playsInline preload="none" poster={poster} src={url}
      onError={() => setFailed(true)} className="h-full max-h-[65svh] w-full object-contain" />
      : <Image src={url} alt={media.attribution?.title || name} fill unoptimized loading="lazy" referrerPolicy="no-referrer"
        sizes="(max-width: 640px) 100vw, 768px" className="object-contain" onError={() => setFailed(true)} />}
  </div>
}

export function ExerciseMediaGallery({ media, name }: { media: ExerciseMedia[]; name: string }) {
  const [index, setIndex] = useState(() => Math.max(0, media.findIndex((item) => item.isPrimary)))
  const [expanded, setExpanded] = useState(false)
  const selected = media[index] ?? media[0]
  if (!selected) return <div role="status" className="flex items-center gap-2 rounded-md border border-border bg-surface-container-low px-3 py-2 text-xs text-on-surface-variant"><ImageOff className="size-4 shrink-0" aria-hidden="true" /><p>Nenhuma mídia disponível.</p></div>
  const controls = <div className="flex flex-wrap items-center justify-between gap-2">
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="icon" title="Mídia anterior" aria-label="Mídia anterior" disabled={index === 0} onClick={() => setIndex((value) => value - 1)}><ChevronLeft /></Button>
      <span role="status" className="text-xs tabular-nums text-on-surface-variant">{index + 1} / {media.length} · {exerciseMediaLabel(selected.type)}</span>
      <Button type="button" variant="outline" size="icon" title="Próxima mídia" aria-label="Próxima mídia" disabled={index >= media.length - 1} onClick={() => setIndex((value) => value + 1)}><ChevronRight /></Button>
    </div>
    {!expanded && <Button type="button" variant="outline" size="sm" onClick={() => setExpanded(true)}><Maximize2 />Ampliar</Button>}
  </div>
  return <section aria-label="Mídias do exercício" className="space-y-3">
    {!expanded && <ExerciseMediaDisplay key={selected.id} media={selected} name={name} />}
    {!expanded && controls}
    {selected.attribution && <ExerciseAttributionView attribution={selected.attribution} compact />}
    <Dialog open={expanded} onOpenChange={setExpanded}>
      <DialogContent className="max-w-5xl rounded-lg">
        <DialogHeader><DialogTitle className="break-words">{name} · {exerciseMediaLabel(selected.type)}</DialogTitle></DialogHeader>
        <div className="space-y-4 p-4">
          {expanded && <ExerciseMediaDisplay key={selected.id} media={selected} name={name} expanded />}
          {controls}
          {selected.attribution && <ExerciseAttributionView attribution={selected.attribution} />}
        </div>
      </DialogContent>
    </Dialog>
  </section>
}
