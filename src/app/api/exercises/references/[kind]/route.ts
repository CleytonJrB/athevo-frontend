import { NextRequest, NextResponse } from "next/server"
import { Api } from "@/lib/api/api"
import { exerciseProxyError } from "@/lib/api/exercise-proxy"
import type { ExerciseReferencePage } from "@/types/exercise"

const kinds = new Set(["categories", "muscles", "equipment"])

export async function GET(request: NextRequest, context: { params: Promise<{ kind: string }> }) {
  const { kind } = await context.params
  if (!kinds.has(kind)) return NextResponse.json({ title: "Referencia nao encontrada." }, { status: 404 })
  try {
    const page = await Api.get<ExerciseReferencePage>(`/api/exercises/references/${kind}`, {
      page: request.nextUrl.searchParams.get("page") ?? 1,
      pageSize: request.nextUrl.searchParams.get("pageSize") ?? 20,
      search: request.nextUrl.searchParams.get("search") ?? undefined,
    }, { signal: request.signal })
    return NextResponse.json(page, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return exerciseProxyError(error, "Nao foi possivel carregar as referencias.")
  }
}
