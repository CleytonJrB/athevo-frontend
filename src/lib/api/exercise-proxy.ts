import { NextResponse } from "next/server"
import { ApiError } from "@/lib/api/api-error"
import { isSameOriginWriteRequest } from "@/lib/api/request-origin"

export const exerciseUuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function exerciseProxyError(error: unknown, title: string) {
  if (error instanceof SyntaxError) {
    return NextResponse.json({ status: 400, title: "Dados invalidos.", code: "EXERCISE_REQUEST_INVALID" }, { status: 400 })
  }
  if (error instanceof ApiError) {
    return NextResponse.json({ status: error.status, instance: error.instance, title, detail: error.message, code: error.code,
      errors: error.errors, traceId: error.traceId }, { status: error.status, headers: { "Cache-Control": "no-store" } })
  }
  return NextResponse.json({ status: 500, title }, { status: 500 })
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

export async function readExerciseWriteBody(request: Request, update = false) {
  if (!isSameOriginWriteRequest(request)) {
    throw new ApiError(403, "Origem da solicitacao nao permitida.")
  }
  if (!request.headers.get("content-type")?.includes("application/json")) throw new SyntaxError()
  const body: unknown = await request.json()
  if (!record(body)) throw new SyntaxError()
  const muscles = body.muscles
  if (muscles != null && (!Array.isArray(muscles) || muscles.some((item) => !record(item)))) throw new SyntaxError()
  // Forward only the public write fields. Tenant, author and audit never come from this body.
  return {
    name: body.name,
    description: body.description,
    categoryId: body.categoryId ?? null,
    muscles: muscles == null ? [] : (muscles as Record<string, unknown>[]).map((item) => ({ muscleId: item.muscleId, role: item.role })),
    equipmentIds: body.equipmentIds ?? [],
    ...(update ? { expectedExerciseVersion: body.expectedExerciseVersion } : {}),
  }
}
