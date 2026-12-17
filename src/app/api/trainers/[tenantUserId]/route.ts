import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import type { TrainerDetails, UpdateInstructorInput } from "@/types/trainer"

interface RouteContext {
  params: Promise<{ tenantUserId: string }>
}

function problem(error: unknown, title: string) {
  if (error instanceof ApiError) {
    return NextResponse.json(
      { detail: error.message, title, traceId: error.traceId },
      { status: error.status },
    )
  }
  return NextResponse.json({ title }, { status: 500 })
}

export async function GET(_request: Request, context: RouteContext) {
  const { tenantUserId } = await context.params
  try {
    return NextResponse.json(
      await Api.get<TrainerDetails>(`/api/trainers/${tenantUserId}`),
    )
  } catch (error) {
    return problem(error, "Nao foi possivel carregar o professor")
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  const { tenantUserId } = await context.params
  try {
    const body = (await request.json()) as UpdateInstructorInput
    await Api.patch(`/api/trainers/${tenantUserId}`, body)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return problem(error, "Nao foi possivel atualizar o professor")
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  const { tenantUserId } = await context.params
  try {
    await Api.delete<void>(`/api/trainers/${tenantUserId}`)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    return problem(error, "Nao foi possivel excluir o professor")
  }
}
