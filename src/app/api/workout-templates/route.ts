import type { NextRequest } from "next/server"
import { forwardWorkout } from "@/lib/api/workout-proxy"
export function GET(request: NextRequest) { return forwardWorkout(request, true) }
export function POST(request: NextRequest) { return forwardWorkout(request, true) }
