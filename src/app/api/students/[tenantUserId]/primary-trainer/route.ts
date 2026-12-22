import { NextResponse } from "next/server"
import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"

export async function PUT(request: Request, context: { params: Promise<{ tenantUserId: string }> }) {
  const { tenantUserId } = await context.params
  try {
    const body: unknown = await request.json()
    await Api.put(`/api/students/${tenantUserId}/primary-trainer`, body)
    return new NextResponse(null, { status: 204 })
  } catch (error) {
    if (error instanceof SyntaxError) return NextResponse.json({ detail: "Dados inválidos." }, { status: 400 })
    if (error instanceof ApiError) {
      return NextResponse.json({ detail: error.message }, { status: error.status })
    }
    return NextResponse.json({ detail: "Não foi possível alterar o professor." }, { status: 500 })
  }
}
