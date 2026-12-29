import type { NextRequest } from "next/server"
import { forwardMyWorkout } from "@/lib/api/my-workout-proxy"

type Context = { params: Promise<{ path: string[] }> }
export async function GET(request: NextRequest, context: Context) { return forwardMyWorkout(request, (await context.params).path) }
