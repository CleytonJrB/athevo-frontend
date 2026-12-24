import type { NextRequest } from "next/server"
import { NextResponse } from "next/server"

import { Api } from "@/lib/api/api"
import { ApiError } from "@/lib/api/api-error"
import type { OverviewResponse } from "@/types/overview"

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams

  try {
    const overview = await Api.get<OverviewResponse>("/api/overview", {
      period: searchParams.get("period") ?? "currentWeek",
      startDate: searchParams.get("startDate") ?? undefined,
      endDate: searchParams.get("endDate") ?? undefined,
    })
    return NextResponse.json(overview)
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json(
        { title: "Nao foi possivel carregar a visao geral", detail: error.message, traceId: error.traceId },
        { status: error.status },
      )
    }

    return NextResponse.json({ title: "Nao foi possivel carregar a visao geral" }, { status: 500 })
  }
}
