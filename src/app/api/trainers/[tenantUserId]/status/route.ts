import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"

interface RouteContext {
  params: Promise<{ tenantUserId: string }>
}

export async function PATCH(request: Request, context: RouteContext) {
  const { tenantUserId } = await context.params
  try {
    const body = (await request.json()) as { status: "active" | "inactive" }
    await Api.patch(`/api/trainers/${tenantUserId}/status`, body)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { detail: error.message, title: "Nao foi possivel alterar o status", traceId: error.traceId },
        { status: error.status },
      )
    }
    return NextResponse.json({ title: "Nao foi possivel alterar o status" }, { status: 500 })
  }
}
