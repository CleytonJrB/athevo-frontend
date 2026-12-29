import type { NextRequest } from "next/server"
import { forwardWorkout } from "@/lib/api/workout-proxy"
type Context = { params: Promise<{ path: string[] }> }
export async function GET(request: NextRequest, context: Context) { return forwardWorkout(request, false, (await context.params).path) }
export async function POST(request: NextRequest, context: Context) { return forwardWorkout(request, false, (await context.params).path) }
export async function PUT(request: NextRequest, context: Context) { return forwardWorkout(request, false, (await context.params).path) }
export async function DELETE(request: NextRequest, context: Context) { return forwardWorkout(request, false, (await context.params).path) }
