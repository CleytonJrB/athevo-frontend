import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import type { ExerciseDetails, ExercisePage } from "@/types/exercise"
import { exerciseProxyError, readExerciseWriteBody } from "@/lib/api/exercise-proxy"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams

  try {
    const exercises = await Api.get<ExercisePage>("/api/exercises", {
      categoryId: searchParams.get("categoryId") ?? undefined,
      equipmentId: searchParams.get("equipmentId") ?? undefined,
      isCustom: searchParams.get("isCustom") ?? undefined,
      languageCode: "pt-BR",
      muscleId: searchParams.get("muscleId") ?? undefined,
      page: searchParams.get("page") ?? 1,
      pageSize: searchParams.get("pageSize") ?? 10,
      search: searchParams.get("search") ?? undefined,
      source: searchParams.get("source") ?? undefined,
    })
    return NextResponse.json(exercises, { headers: { "Cache-Control": "no-store" } })
  } catch (error) {
    return exerciseProxyError(error, "Não foi possível carregar os exercícios")
  }
}

export async function POST(request: Request) {
  try {
    const body = await readExerciseWriteBody(request)
    const exercise = await Api.post<ExerciseDetails>("/api/exercises", body)
    return NextResponse.json(exercise, { status: 201, headers: { "Cache-Control": "no-store", Location: `/api/exercises/${exercise.id}` } })
  } catch (error) {
    return exerciseProxyError(error, "Nao foi possivel cadastrar o exercicio.")
  }
}
