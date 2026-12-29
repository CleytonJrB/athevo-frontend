import "server-only"

import { NextResponse, type NextRequest } from "next/server"
import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import { workoutUuid } from "@/lib/workouts/workout-navigation"

const headers = { "Cache-Control": "no-store" }
export async function forwardMyWorkout(request: NextRequest, path: string[] = []) {
  const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers })
  try {
    if (path.length === 0) {
      const params = { page: request.nextUrl.searchParams.get("page") ?? "1", pageSize: request.nextUrl.searchParams.get("pageSize") ?? "10" }
      return json(await Api.get("/api/me/workouts", params, { signal: request.signal }))
    }
    if (path.length === 3 && workoutUuid.test(path[0]) && path[1] === "revisions" && workoutUuid.test(path[2]))
      return json(await Api.get(`/api/me/workouts/${path[0]}/revisions/${path[2]}`, undefined, { signal: request.signal }))
    return json({ title: "Treino não encontrado." }, 404)
  } catch (error) {
    if (error instanceof ApiError) return json({ title: "Não foi possível carregar seus treinos.",
      detail: error.status >= 500 ? "Serviço de treinos indisponível." : error.message,
      code: error.code, errors: error.errors }, error.status)
    return json({ title: "Serviço de treinos indisponível." }, 503)
  }
}
