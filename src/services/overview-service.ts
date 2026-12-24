import axios from "axios"

import type { OverviewFilter, OverviewResponse } from "@/types/overview"

export async function getOverview(filter: OverviewFilter, signal?: AbortSignal) {
  const response = await axios.get<OverviewResponse>("/api/overview", {
    params: filter,
    signal,
  })
  return response.data
}
