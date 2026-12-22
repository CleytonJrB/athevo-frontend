import { NextResponse } from "next/server"
import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import type { StudentEdit } from "@/types/student"

export async function GET(_request: Request, context: { params: Promise<{ tenantUserId: string }> }) {
  const { tenantUserId } = await context.params
  try {
    return NextResponse.json(await Api.get<StudentEdit>(`/api/students/${tenantUserId}/edit`))
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ detail: error.message }, { status: error.status })
    }
    return NextResponse.json({ detail: "Não foi possível carregar o aluno." }, { status: 500 })
  }
}
