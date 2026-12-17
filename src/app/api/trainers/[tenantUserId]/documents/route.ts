import axios, { isAxiosError } from "axios"
import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import type { InstructorDocumentItem, InstructorDocumentCategory } from "@/types/trainer"

interface RouteContext {
  params: Promise<{ tenantUserId: string }>
}

interface UploadAuthorization {
  documentId: string
  uploadUrl: string
  headers: Record<string, string>
}

const categories = new Set<InstructorDocumentCategory>([
  "professional-registration", "graduation-diploma",
  "specialization-certificate", "course-certificate",
])
const maximumBytes = 10 * 1024 * 1024

function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ detail: error.message, traceId: error.traceId }, { status: error.status })
  }
  return NextResponse.json({ detail: "Não foi possível enviar o documento." }, { status: 500 })
}

export async function GET(_request: Request, context: RouteContext) {
  const { tenantUserId } = await context.params
  try {
    return NextResponse.json(await Api.get<InstructorDocumentItem[]>(
      `/api/trainers/${tenantUserId}/documents`,
    ))
  } catch (error) {
    return errorResponse(error)
  }
}

export async function POST(request: Request, context: RouteContext) {
  const { tenantUserId } = await context.params
  const declaredLength = Number(request.headers.get("content-length"))
  if (declaredLength > maximumBytes + 16384) {
    return NextResponse.json({ detail: "A imagem deve ter até 10 MB." }, { status: 413 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get("file")
    const category = formData.get("category")
    const expiresOn = formData.get("expiresOn")
    if (!(file instanceof File) || !["image/jpeg", "image/png"].includes(file.type)
      || file.size < 1 || file.size > maximumBytes
      || typeof category !== "string" || !categories.has(category as InstructorDocumentCategory)
      || (expiresOn !== null && (typeof expiresOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(expiresOn)))) {
      return NextResponse.json({ detail: "Selecione uma imagem JPG ou PNG de até 10 MB e uma categoria válida." }, { status: 400 })
    }

    const authorization = await Api.post<UploadAuthorization>(
      `/api/trainers/${tenantUserId}/documents/uploads`,
      { category, contentType: file.type, byteSize: file.size, expiresOn: expiresOn || null },
    )
    try {
      await axios.put(authorization.uploadUrl, Buffer.from(await file.arrayBuffer()), {
        headers: authorization.headers,
        maxBodyLength: maximumBytes,
        timeout: 30_000,
        withCredentials: false,
      })
    } catch (error) {
      const status = isAxiosError(error) ? error.response?.status : undefined
      return NextResponse.json({ detail: status
        ? `O armazenamento recusou a imagem (HTTP ${status}).`
        : "Não foi possível conectar ao armazenamento de imagens." }, { status: 502 })
    }
    return NextResponse.json(await Api.post<InstructorDocumentItem>(
      `/api/trainers/${tenantUserId}/documents/${authorization.documentId}/confirm`,
    ), { status: 201 })
  } catch (error) {
    return errorResponse(error)
  }
}
