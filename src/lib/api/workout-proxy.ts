import "server-only"

import { NextResponse, type NextRequest } from "next/server"
import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import { isSameOriginWriteRequest } from "@/lib/api/request-origin"
import { workoutUuid } from "@/lib/workouts/workout-navigation"

const headers = { "Cache-Control": "no-store" }
function json(data: unknown, status = 200) { return NextResponse.json(data, { status, headers }) }
async function actionBody(request: Request, allowed: string[], limit = 4096) {
  if (!request.headers.get("content-type")?.includes("application/json")) throw new SyntaxError()
  const reader = request.body?.getReader()
  if (!reader) throw new SyntaxError()
  const decoder = new TextDecoder()
  let text = ""
  let size = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) { await reader.cancel(); throw new ApiError(413, "Solicitação muito grande.") }
      text += decoder.decode(value, { stream: true })
    }
    text += decoder.decode()
  } finally { reader.releaseLock() }
  const body: unknown = JSON.parse(text)
  if (!body || typeof body !== "object" || Array.isArray(body) || Object.keys(body).some((key) => !allowed.includes(key))) throw new SyntaxError()
  return body as Record<string, unknown>
}

function publicObject(value: unknown, fields: string[]): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).every((key) => fields.includes(key)))
}
async function contentBody(request: Request, template: boolean, update: boolean) {
  const fields = ["name", "objective", "weeklySessions", "notes", "divisions", ...(template ? [] : ["endsOn"]), ...(update ? ["version"] : template ? [] : ["studentTenantUserId"])]
  const body = await actionBody(request, fields, 1048576)
  const itemFields = ["id", "exerciseId", "mode", "sets", "repetitionMin", "repetitionMax", "durationSeconds", "restSeconds", "notes", ...(template ? [] : ["loadValue", "loadUnit"])]
  if (!Array.isArray(body.divisions) || body.divisions.some((division) => !publicObject(division, ["id", "name", "notes", "items"])
    || !Array.isArray(division.items) || division.items.some((item) => !publicObject(item, itemFields)))) throw new SyntaxError()
  return body
}

// Only approved management contracts are exposed. Identity always comes from Api's session.
export async function forwardWorkout(request: NextRequest, templates: boolean, path: string[] = []) {
  try {
    const root = templates ? "/api/workout-templates" : "/api/workouts"
    const method = request.method
    const id = path[0]
    const action = path[1]
    const isId = Boolean(id && workoutUuid.test(id))
    if (method === "GET") {
      if (path.length === 0 || (!templates && path.length === 1 && id === "eligible-students")) {
        const keys = path.length || templates ? ["search", "page", "pageSize"]
          : ["search", "page", "pageSize", "studentTenantUserId", "responsibleInstructorTenantUserId", "editorialStatus", "validity"]
        const params: Record<string, string | number> = { page: 1, pageSize: 10 }
        for (const key of keys) { const value = request.nextUrl.searchParams.get(key); if (value !== null) params[key] = value }
        return json(await Api.get(`${root}${path.length ? "/eligible-students" : ""}`, params, { signal: request.signal }))
      }
      if (isId && path.length === 1) return json(await Api.get(`${root}/${id}`, undefined, { signal: request.signal }))
      if (!templates && isId && path.length === 2 && action === "edit")
        return json(await Api.get(`${root}/${id}/edit`, undefined, { signal: request.signal }))
      if (!templates && path.length === 3 && id === "eligible-students" && workoutUuid.test(path[1]) && path[2] === "responsible-instructor")
        return json(await Api.get(`${root}/eligible-students/${path[1]}/responsible-instructor`, undefined, { signal: request.signal }))
      if (!templates && isId && path.length === 3 && action === "revisions" && workoutUuid.test(path[2]))
        return json(await Api.get(`${root}/${id}/revisions/${path[2]}`, undefined, { signal: request.signal }))
    }
    if (method === "POST" || method === "DELETE" || method === "PUT") {
      if (!isSameOriginWriteRequest(request)) return json({ title: "Origem da solicitação não permitida." }, 403)
      if (method === "POST" && path.length === 0) return json(await Api.post(root, await contentBody(request, templates, false)), 201)
      if (!isId) return json({ title: "Recurso não encontrado." }, 404)
      if (method === "PUT" && ((templates && path.length === 1) || (!templates && path.length === 2 && action === "draft")))
        return json(await Api.put(`${root}/${id}${templates ? "" : "/draft"}`, await contentBody(request, templates, true)))
      if (method === "DELETE" && ((templates && path.length === 1) || (!templates && path.length === 2 && action === "draft"))) {
        const version = request.nextUrl.searchParams.get("version") ?? ""
        const query = new URLSearchParams({ version })
        await Api.delete(`${root}/${id}${templates ? "" : "/draft"}?${query}`)
        return new NextResponse(null, { status: 204, headers })
      }
      if (method === "POST" && path.length === 2) {
        const allowed = templates ? action === "instantiate" : action === "archive" || action === "publish" || action === "revisions"
        if (allowed) {
          const fields = templates ? ["version", "studentTenantUserId"] : action === "publish"
            ? ["version", "replacementWorkoutId", "replacementRevisionId", "replacementVersion"] : ["version"]
          const body = await actionBody(request, fields)
          return json(await Api.post(`${root}/${id}/${action}`, body), templates ? 201 : 200)
        }
      }
    }
    return json({ title: "Recurso não encontrado." }, 404)
  } catch (error) {
    if (error instanceof SyntaxError) return json({ title: "Dados inválidos.", code: "workout.request_invalid" }, 400)
    if (error instanceof ApiError) return json({ title: "Não foi possível concluir a solicitação de treinos.",
      detail: error.status >= 500 ? "Serviço de treinos indisponível." : error.message,
      code: error.code, errors: error.errors, traceId: error.traceId }, error.status)
    return json({ title: "Serviço de treinos indisponível." }, 503)
  }
}
