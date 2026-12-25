import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import type { ExerciseDetails } from "@/types/exercise"
import { exerciseProxyError, readExerciseWriteBody } from "@/lib/api/exercise-proxy"

interface ExerciseRouteContext {
  params: Promise<{ id: string }>
}

export async function PUT(request: Request, context: ExerciseRouteContext) {
  const { id } = await context.params
  if (!uuidPattern.test(id)) return NextResponse.json({ title: "Identificador invalido." }, { status: 400 })
  try {
    const body = await readExerciseWriteBody(request, true)
    const exercise = await Api.put<ExerciseDetails>(`/api/exercises/${id}`, body)
    return NextResponse.json(exercise, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return exerciseProxyError(error, "Nao foi possivel salvar o exercicio.")
  }
}

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export async function GET(
  _request: Request,
  context: ExerciseRouteContext,
) {
  const { id } = await context.params

  if (!uuidPattern.test(id)) {
    return NextResponse.json(
      { title: "Identificador de exercício inválido" },
      { status: 400 },
    )
  }

  try {
    const exercise = await Api.get<ExerciseDetails>(`/api/exercises/${id}`, {
      languageCode: "pt-BR",
    })
    return NextResponse.json(exercise, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return exerciseProxyError(error, "Não foi possível carregar o exercício")
  }
}
