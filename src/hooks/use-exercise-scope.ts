"use client"

import { useSession } from "next-auth/react"
import type { ExerciseQueryScope } from "@/lib/exercises/exercise-query-keys"

export function useExerciseScope() {
  const { data: session, status } = useSession()
  const scope: ExerciseQueryScope = {
    tenantId: session?.user?.tenantId ?? "",
    userId: session?.user?.id ?? "",
    role: session?.user?.role ?? "",
  }
  const ready = status === "authenticated" && !session?.error
    && Boolean(scope.tenantId && scope.userId && scope.role)
  return { scope, ready, loading: status === "loading", scopeId: JSON.stringify(scope) }
}
