import type { NextRequest } from "next/server"
import { forwardMyWorkout } from "@/lib/api/my-workout-proxy"

export async function GET(request: NextRequest) { return forwardMyWorkout(request) }
