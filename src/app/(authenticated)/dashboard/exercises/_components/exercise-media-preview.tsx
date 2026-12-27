"use client"

import Image from "next/image"
import { useState } from "react"
import { ImageOff } from "lucide-react"
import type { ExerciseMedia } from "@/types/exercise"
import { exercisePreviewUrl } from "@/lib/exercises/exercise-media"

export function ExerciseMediaPreview({ media, name }: { media: ExerciseMedia | null; name: string }) {
  const [failed, setFailed] = useState(false)
  const url = exercisePreviewUrl(media)
  return url && !failed ? <Image src={url} alt={media?.attribution?.title || name} fill unoptimized loading="lazy"
    referrerPolicy="no-referrer" sizes="(max-width: 768px) 100vw, 400px" className="object-contain" onError={() => setFailed(true)} />
    : <ImageOff role="img" aria-label={failed ? "Falha ao carregar miniatura" : media ? "Prévia indisponível" : "Sem mídia"} strokeWidth={1.5} className="size-6 text-on-surface-variant" />
}
