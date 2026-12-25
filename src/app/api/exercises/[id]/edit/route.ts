import { NextResponse } from "next/server"
import { Api } from "@/lib/api/api"
import { exerciseProxyError, exerciseUuidPattern } from "@/lib/api/exercise-proxy"
import type { ExerciseEdit } from "@/types/exercise"

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  if (!exerciseUuidPattern.test(id)) return NextResponse.json({ title: "Identificador invalido." }, { status: 400 })
  try {
    const exercise = await Api.get<ExerciseEdit>(`/api/exercises/${id}/edit`, undefined, { signal: request.signal })
    return NextResponse.json(exercise, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return exerciseProxyError(error, "Nao foi possivel carregar o exercicio para edicao.")
  }
}
