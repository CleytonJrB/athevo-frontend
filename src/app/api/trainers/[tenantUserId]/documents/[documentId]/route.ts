import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"

interface RouteContext {
  params: Promise<{ tenantUserId: string; documentId: string }>
}

function errorResponse(error: unknown) {
  if (error instanceof ApiError) {
    return NextResponse.json({ detail: error.message, traceId: error.traceId }, { status: error.status })
  }
  return NextResponse.json({ detail: "Não foi possível acessar o documento." }, { status: 500 })
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { tenantUserId, documentId } = await context.params
  try {
    await Api.delete(`/api/trainers/${tenantUserId}/documents/${documentId}`)
    return new Response(null, { status: 204 })
  } catch (error) {
    return errorResponse(error)
  }
}
