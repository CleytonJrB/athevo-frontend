"use client"

import { useSession } from "next-auth/react"
import { TenantRole } from "@/lib/tenant-role"
import type { WorkoutScope } from "@/lib/workouts/workout-query-keys"

export function useWorkoutScope() {
  const { data: session, status } = useSession()
  const scope: WorkoutScope = { tenantId: session?.user?.tenantId ?? "", userId: session?.user?.id ?? "", role: session?.user?.role ?? "" }
  const authenticated = status === "authenticated" && !session?.error && Boolean(scope.tenantId && scope.userId && scope.role)
  // Workouts has its own matrix; permissions from Exercises do not apply here.
  const allowed = scope.role === TenantRole.Owner || scope.role === TenantRole.Administrator
    || scope.role === TenantRole.Manager || scope.role === TenantRole.Instructor
  const sessionExpired = status === "unauthenticated" || session?.error === "RefreshAccessTokenError"
  return { scope, scopeId: JSON.stringify(scope), loading: status === "loading", authenticated, allowed, sessionExpired, ready: authenticated && allowed }
}
