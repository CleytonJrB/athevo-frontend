import type { ExerciseMedia } from "../../types/exercise"

export function safeExerciseLink(value: string | null | undefined): string | null {
  if (!value || value.length > 2048) return null
  try {
    const url = new URL(value)
    return url.protocol === "https:" && !url.username && !url.password && !url.port && !url.hash ? url.href : null
  } catch { return null }
}

export function safeExerciseMediaUrl(value: string | null | undefined): string | null {
  const safe = safeExerciseLink(value)
  if (!safe) return null
  const url = new URL(safe)
  return url.hostname === "wger.de" && url.pathname.startsWith("/media/") ? safe : null
}

export function exercisePreviewUrl(media: ExerciseMedia | null | undefined): string | null {
  if (!media || ![1, 2, 3].includes(media.type)) return null
  return safeExerciseMediaUrl(media.thumbnailUrl) ?? (media.type === 3 ? null : safeExerciseMediaUrl(media.url))
}

export function exerciseMediaLabel(type: number): string {
  return type === 1 ? "Imagem" : type === 2 ? "GIF" : type === 3 ? "Vídeo" : "Mídia"
}

export function exercisePageAfterDelete(page: number, total: number, pageSize: number): number {
  return Math.max(1, Math.min(page, Math.ceil(Math.max(0, total - 1) / pageSize)))
}
