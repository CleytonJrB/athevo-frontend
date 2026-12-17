import axios from "axios"
import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import type { InstructorDocumentReadResult } from "@/types/trainer"

interface RouteContext {
  params: Promise<{ tenantUserId: string; documentId: string }>
}

export async function GET(_request: Request, context: RouteContext) {
  const { tenantUserId, documentId } = await context.params
  try {
    const document = await Api.get<InstructorDocumentReadResult>(
      `/api/trainers/${tenantUserId}/documents/${documentId}`,
    )
    const image = await axios.get<ArrayBuffer>(document.url, {
      responseType: "arraybuffer",
      maxContentLength: 20 * 1024 * 1024,
      timeout: 15_000,
      withCredentials: false,
    })
    return new Response(new Uint8Array(image.data), {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": "image/webp",
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
      },
    })
  } catch (error) {
    const status = error instanceof ApiError ? error.status : 502
    return NextResponse.json({ detail: "Não foi possível abrir o documento." }, { status,
      headers: { "Cache-Control": "private, no-store" } })
  }
}
